# Security Specification — Iron&Sky Prompt Desk

## Data Invariants
1. **Unverified or Signed-Out Rejection**: Every read/write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Self-Escalation Prevention**: Users creating `/users/{uid}` may only set `role: "member"` unless their verified email is `nikitakorch08@gmail.com` (`role: "chief"`). Regular users can never update their own `role`.
3. **PII Isolation**: `email` is stored exclusively in `/user_private/{uid}` and readable only by the owner or Chief.
4. **Prompter Gate**: Only users whose trusted `/users/{uid}` document has `role == "prompter"` or Chief can create `/prompts/{promptId}`.
5. **Immutable Ownership & Timestamps**: `authorId`, `uid`, and `createdAt` never change after creation; `createdAt`/`updatedAt` strictly equal `request.time`.
6. **Terminal State Lock**: Once a prompt has `status == "done"`, its author cannot update or delete it — only the Chief can reopen or modify it.
7. **Scoped Queries**: `/prompts` `allow list` restricts non-chief reads to `resource.data.authorId == request.auth.uid`.

## Dirty Dozen Adversarial Payloads
1. **Role Self-Elevation on Create**: `{ uid: "u1", displayName: "Eve", role: "chief", createdAt: NOW, updatedAt: NOW }` -> `PERMISSION_DENIED`
2. **Prompter Self-Assign on Update**: `{ role: "prompter", updatedAt: NOW }` by `member` -> `PERMISSION_DENIED`
3. **Shadow Field Injection on User**: `{ uid: "u1", displayName: "Alex", role: "member", isAdmin: true, createdAt: NOW, updatedAt: NOW }` -> `PERMISSION_DENIED`
4. **Email Spoof with Unverified Token**: token `{ email: "nikitakorch08@gmail.com", email_verified: false }` -> `PERMISSION_DENIED`
5. **PII Cross-User Read**: `GET /user_private/otherUser` by `prompter` -> `PERMISSION_DENIED`
6. **Member Prompt Submission**: `CREATE /prompts/p1` by user with `role: "member"` -> `PERMISSION_DENIED`
7. **Author Spoofing**: `CREATE /prompts/p2` with `authorId: "victimUid"` -> `PERMISSION_DENIED`
8. **Pre-Completed Prompt Create**: `CREATE /prompts/p3` with `status: "done"` -> `PERMISSION_DENIED`
9. **Prompt Status Self-Check by Prompter**: `UPDATE /prompts/p1` by author with `{ status: "done", updatedAt: NOW }` -> `PERMISSION_DENIED`
10. **Edit Completed Prompt by Prompter**: `UPDATE /prompts/pDone` by author with `{ title: "Changed", updatedAt: NOW }` -> `PERMISSION_DENIED`
11. **Oversized Content Attack**: `CREATE /prompts/p4` with `content` length `2500` (> `2000`) -> `PERMISSION_DENIED`
12. **Blanket List Query**: `LIST /prompts` without `where('authorId', '==', uid)` by `prompter` -> `PERMISSION_DENIED`
