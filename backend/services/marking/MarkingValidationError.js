class MarkingValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'MarkingValidationError';
    }
}

module.exports = MarkingValidationError;
