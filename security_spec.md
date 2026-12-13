# ROYAL LUDO Security Specification

## 1. Data Invariants
1. **Strict Ownership**: A player document at `/players/{userId}` can only be read or created/updated by the verified authenticated user whose `request.auth.uid == userId`.
2. **One-Time 1,000-Coin First-Login Bonus**: Creating `/players/{userId}` MUST initialize `coins == 1000`, `welcomeBonusClaimed == true`, `matchesPlayed == 0`, `matchesWon == 0`, and `createdAt == request.time`. A user cannot mint extra coins on creation or re-claim the bonus.
3. **Immutable Identity & Timestamps**: `uid`, `welcomeBonusClaimed`, and `createdAt` cannot change after creation. `updatedAt` must always equal `request.time`.
4. **Action-Bounded Coin Transitions**: Updates to `coins` are permitted only via explicit stake deduction (`-100` or `-250` with `matchesPlayed + 1` and `coins >= 0`) or victory reward (`+250` or `+600` with `matchesWon + 1`), never arbitrary positive increments.
5. **No Blanket List / No Delete**: `list` and `delete` are denied on `/players/{userId}` so players cannot enumerate other accounts or delete & re-create their wallet to farm the 1,000-coin signup bonus.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: `auth = null` attempting `setDoc(/players/user1, { coins: 1000, ... })` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `auth.token.email_verified = false` attempting to create `/players/user1` -> `PERMISSION_DENIED`.
3. **Cross-User Spoofing**: `auth.uid = "userA"` attempting to read or write `/players/userB` -> `PERMISSION_DENIED`.
4. **UID Field Mismatch**: `auth.uid = "userA"` creating `/players/userA` with `data.uid = "userB"` -> `PERMISSION_DENIED`.
5. **Coin Inflation on Signup**: Creating `/players/userA` with `coins: 999999` instead of `1000` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: Creating or updating `/players/userA` with an extra key `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Arbitrary Coin Minting Update**: Updating `/players/userA` with `coins: existing.coins + 5000` -> `PERMISSION_DENIED`.
8. **Negative Balance Overdraft**: Entering a `-250` coin match when `existing.coins == 100` (`incoming.coins == -150`) -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating or updating with `createdAt` / `updatedAt` different from `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Updating `welcomeBonusClaimed: false` or `uid: "other"` -> `PERMISSION_DENIED`.
11. **Wallet Delete & Re-Farm**: Deleting `/players/userA` to recreate it for another 1,000 coins -> `PERMISSION_DENIED`.
12. **Directory Scraping / List**: Calling `getDocs(collection(db, "players"))` -> `PERMISSION_DENIED`.
