import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BoardDesignConfig,
  DiceFace,
  MatchRoomDoc,
  MatchRoomSeat,
  PlayerColor,
  PlayerSeat,
  TeamId,
  TokenState,
} from '../types/ludo';
import { COLOR_META, createInitialTokens, PLAYER_ORDER } from './ludoEngine';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function defaultTeamForSeatIndex(idx: number): TeamId {
  return idx % 2 === 0 ? 'A' : 'B';
}

export async function createMatchRoom(params: {
  hostUid: string;
  hostName: string;
  mode: 'online' | 'friends' | 'team-up';
  isPublic: boolean;
  maxPlayers: number;
  stake: 0 | 100 | 250;
  design: BoardDesignConfig;
}): Promise<MatchRoomDoc> {
  const roomCode = generateRoomCode();
  const path = `rooms/${roomCode}`;
  const cleanName = params.hostName.trim().slice(0, 16) || 'Host';

  const seats: MatchRoomSeat[] = [];
  for (let i = 0; i < params.maxPlayers; i++) {
    const color = PLAYER_ORDER[i];
    seats.push({
      color,
      name: i === 0 ? cleanName : `${COLOR_META[color].label} Seat`,
      control: i === 0 ? 'human' : 'off',
      uid: i === 0 ? params.hostUid : '',
      team: params.mode === 'team-up' ? defaultTeamForSeatIndex(i) : '',
    });
  }

  const initialTokens = createInitialTokens(
    seats.map((s) => ({
      color: s.color,
      name: s.name,
      control: s.control,
      uid: s.uid,
      team: s.team === '' ? undefined : s.team,
    }))
  );

  const roomDoc: MatchRoomDoc = {
    roomCode,
    hostUid: params.hostUid,
    mode: params.mode,
    isPublic: params.isPublic,
    status: 'waiting',
    maxPlayers: params.maxPlayers,
    stake: params.stake,
    boardTheme: params.design.theme,
    tokenStyle: params.design.tokenStyle,
    playerUids: [params.hostUid],
    seats,
    tokens: initialTokens,
    activeColor: 'red',
    phase: 'WAIT_ROLL',
    diceValue: 6,
    consecutiveSixes: 0,
    turnNumber: 1,
    lastActionText: `${cleanName} opened room ${roomCode}`,
    winnerColor: '',
  };

  try {
    await setDoc(doc(db, 'rooms', roomCode), {
      ...roomDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return roomDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function joinMatchRoom(params: {
  roomCode: string;
  uid: string;
  displayName: string;
  preferredTeam?: TeamId;
}): Promise<MatchRoomDoc> {
  const code = params.roomCode.trim().toUpperCase();
  const path = `rooms/${code}`;
  try {
    const ref = doc(db, 'rooms', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(`Room ${code} was not found.`);
    }
    const data = snap.data() as MatchRoomDoc;

    // Already inside room
    if (data.playerUids.includes(params.uid)) {
      return data;
    }

    if (data.status !== 'waiting') {
      throw new Error(`Room ${code} has already started.`);
    }

    if (data.playerUids.length >= data.maxPlayers) {
      throw new Error(`Room ${code} is already full.`);
    }

    const cleanName = params.displayName.trim().slice(0, 16) || 'Player';
    const nextSeats = data.seats.map((s) => ({ ...s }));

    // Find matching open seat (preferring requested team in team-up mode)
    let openIdx = -1;
    if (data.mode === 'team-up' && params.preferredTeam) {
      openIdx = nextSeats.findIndex(
        (s) => s.control === 'off' && s.team === params.preferredTeam
      );
    }
    if (openIdx === -1) {
      openIdx = nextSeats.findIndex((s) => s.control === 'off');
    }
    if (openIdx === -1) {
      throw new Error(`No open seats left in room ${code}.`);
    }

    nextSeats[openIdx] = {
      ...nextSeats[openIdx],
      name: cleanName,
      control: 'human',
      uid: params.uid,
    };

    const nextPlayerUids = [...data.playerUids, params.uid];
    const lastActionText = `${cleanName} joined the court`;

    await updateDoc(ref, {
      playerUids: nextPlayerUids,
      seats: nextSeats,
      lastActionText,
      updatedAt: serverTimestamp(),
    });

    return {
      ...data,
      playerUids: nextPlayerUids,
      seats: nextSeats,
      lastActionText,
    };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('was not found') ||
        err.message.includes('already started') ||
        err.message.includes('already full') ||
        err.message.includes('No open seats'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchPublicWaitingRooms(): Promise<MatchRoomDoc[]> {
  const path = 'rooms';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('status', '==', 'waiting'),
      limit(8)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MatchRoomDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function startMatchRoom(
  room: MatchRoomDoc,
  fillEmptyWithBots: boolean
): Promise<void> {
  const path = `rooms/${room.roomCode}`;
  const filledSeats: MatchRoomSeat[] = room.seats.map((seat) => {
    if (seat.control !== 'off') return seat;
    if (!fillEmptyWithBots) return seat;
    return {
      ...seat,
      name: `${COLOR_META[seat.color].label} Bot`,
      control: 'bot',
      uid: '',
    };
  });

  const playerSeats: PlayerSeat[] = filledSeats.map((s) => ({
    color: s.color,
    name: s.name,
    control: s.control,
    uid: s.uid || undefined,
    team: s.team === '' ? undefined : s.team,
  }));

  const tokens = createInitialTokens(playerSeats);
  const firstActive = filledSeats.find((s) => s.control !== 'off')?.color ?? 'red';

  try {
    await updateDoc(doc(db, 'rooms', room.roomCode), {
      status: 'playing',
      seats: filledSeats,
      tokens,
      activeColor: firstActive,
      phase: 'WAIT_ROLL',
      turnNumber: 1,
      lastActionText: 'Match started — roll the Royal Dice!',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function commitRoomTurnUpdate(
  roomCode: string,
  patch: {
    status: 'playing' | 'finished';
    tokens: TokenState[];
    activeColor: PlayerColor;
    phase: 'WAIT_ROLL' | 'SELECT_TOKEN';
    diceValue: DiceFace;
    consecutiveSixes: number;
    turnNumber: number;
    lastActionText: string;
    winnerColor: string;
  }
): Promise<void> {
  const path = `rooms/${roomCode}`;
  try {
    await updateDoc(doc(db, 'rooms', roomCode), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteWaitingRoom(roomCode: string): Promise<void> {
  const path = `rooms/${roomCode}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomCode));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
