import { createPagesAdminUsersHandler } from "../users.js";

export const onRequest = createPagesAdminUsersHandler({ isItem: true });
