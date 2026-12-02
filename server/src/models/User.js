import mongoose from 'mongoose'

export const STAFF_ROLES = ['admin', 'team']

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Only the bcrypt hash is stored, never the real password. select:false keeps it out of queries by default.
    password: { type: String, required: true, select: false },
    // Access level. No role = can log in but sees nothing: an admin must grant access first.
    // admin = full access (later: manage team); team = works on enquiries and prospects
    role: { type: String, enum: ['admin', 'team'] },
  },
  { timestamps: true },
)

export default mongoose.models.User || mongoose.model('User', userSchema)
