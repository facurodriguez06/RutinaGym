import { createPagesAdminInvitesHandler } from "../invite-codes.js";

export const onRequest = createPagesAdminInvitesHandler({ isItem: true });
