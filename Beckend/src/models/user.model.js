import bcrypt from "bcryptjs"
import mongoose from "mongoose"

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true, minlength: 8, select: false },
        role: { type: String, enum: ["admin", "doctor", "patient"], default: "patient", required: true },
        specialization: { type: String, trim: true, default: "" },
        experience: { type: Number, min: 0, default: 0 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
)

userSchema.pre("save", async function () {
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 12)
    }
})

userSchema.methods.comparePassword = function (password) {
    return bcrypt.compare(password, this.password)
}

userSchema.set("toJSON", {
    transform(_document, result) {
        delete result.password
        delete result.__v
        return result
    },
})

const User = mongoose.model("User", userSchema)
export default User
