const router = require('./answers.routes');
const answersService = require('./answers.service');
const Answer = require('./answers.model');
module.exports = { router, answersService, Answer };
