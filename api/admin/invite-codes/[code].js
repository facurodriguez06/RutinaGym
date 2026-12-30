"use strict";

const { createAdminInvitesHandler } = require("../invite-codes");

module.exports = createAdminInvitesHandler({ isItem: true });
