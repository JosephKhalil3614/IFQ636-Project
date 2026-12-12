const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { listResults, getResult } = require('../controllers/quizResultController');

const router = express.Router();

router.use(protect, (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Authentication required.' });
    if (req.user.role !== 'student') {
        return res.status(403).json({ message: 'Only students can view their quiz results.' });
    }
    res.set('Cache-Control', 'no-store');
    next();
});

router.get('/', listResults);
router.get('/:resultId', getResult);

module.exports = router;
