import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const voteSchema = new Schema({
    poll: {
        type: Schema.Types.ObjectId,
        ref: 'Poll',
        required: true
    },
    /**
     * The user (Student, Staff, etc.) who cast the vote.
     */
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    /**
     * The specific 'BoothApplication' the user voted for.
     * Your application logic must ensure this application ID
     * is one of the valid options in the 'Poll.options' array.
     */
    votedForApplication: {
        type: Schema.Types.ObjectId,
        ref: 'BoothApplication',
        required: true
    }
}, { timestamps: true });

/**
 * CRITICAL INDEX:
 * This composite unique index is the core mechanism that
 * prevents a user from voting more than once in the same poll.
 */
voteSchema.index({ poll: 1, user: 1 }, { unique: true });

/**
 * This index speeds up counting the votes for a specific
 * application within a poll.
 */
voteSchema.index({ poll: 1, votedForApplication: 1 });

export default model('Vote', voteSchema);