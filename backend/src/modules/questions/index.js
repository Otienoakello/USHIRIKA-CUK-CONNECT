const router = require('./questions.routes');
const questionsService = require('./questions.service');
const Question = require('./questions.model');
module.exports = { router, questionsService, Question };
