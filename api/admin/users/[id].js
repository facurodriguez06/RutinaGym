"use strict";

const { createAdminUsersHandler } = require("../users");

module.exports = createAdminUsersHandler({ isItem: true });
