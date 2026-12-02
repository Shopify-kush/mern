import mongoose from 'mongoose'

// Sequence numbers (e.g. enquiry reference numbers). One document per sequence: { _id: 'enquiry', seq: 42 }
const Counter = mongoose.models.Counter || mongoose.model('Counter', new mongoose.Schema({ _id: String, seq: Number }))

// Atomic: two enquiries arriving at the same moment can never get the same number
export async function nextSeq(name) {
  const doc = await Counter.collection.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  )
  return doc.seq
}
