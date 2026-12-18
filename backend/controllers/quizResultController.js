const mongoose = require('mongoose');
const resultService = require('../services/quizResultService');

function positiveInteger(value, fallback, maximum) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || Number(value) > maximum) {
        return null;
    }
    return Number(value);
}

async function listResults(req, res) {
    const page = positiveInteger(req.query.page, 1, 1000000);
    const limit = positiveInteger(req.query.limit, 20, 100);
    if (!page || !limit) {
        return res.status(400).json({ message: 'Use a page from 1 to 1000000 and a limit from 1 to 100.' });
    }
    try {
        const history = await resultService.listStudentResults(req.user.id, page, limit);
        return res.json(history);
    } catch {
        return res.status(500).json({ message: 'Unable to load quiz results.' });
    }
}

async function getResult(req, res) {
    if (!mongoose.isObjectIdOrHexString(req.params.resultId)) {
        return res.status(400).json({ message: 'Invalid result ID.' });
    }
    try {
        const result = await resultService.getStudentResult(req.user.id, req.params.resultId);
        if (!result) return res.status(404).json({ message: 'Result not found.' });
        return res.json({ result });
    } catch {
        return res.status(500).json({ message: 'Unable to load quiz feedback.' });
    }
}

module.exports = { listResults, getResult };
