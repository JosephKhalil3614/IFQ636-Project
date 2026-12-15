// Strategies share this contract so the engine does not select scoring rules.
class MarkingStrategy {
    markQuestion(question, selectedOptionIndex) {
        throw new Error('A marking strategy must implement markQuestion.');
    }
}

module.exports = MarkingStrategy;
