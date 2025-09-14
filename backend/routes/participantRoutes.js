// routes/participantRoutes.js
const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const { getParticipantEvents } = require('../controllers/participantController');

router.get('/participant/events', authenticate, getParticipantEvents);

module.exports = router;
