const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const signUpSchema = mongoose.Schema({
  username: {
    type: String,
   required: [true, "Name is required"],
    minlength: [3, "Name must be at least 3 characters"],
    maxlength: [50, "Name cannot exceed 50 characters"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    trim: true,
    lowercase: true,
    validate: {
      validator: function (v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: (props) => `${props.value} is not a valid email address`,
    },
  },
  password: {
    type: String,
    required:[true, 'Password is required'],
    minlength: [12, 'Password length must be at least 12 characters long'],
    maxlength: [72, 'Password cannot exceed 72 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default:'user',
  },
  authVersion: {
    type: Number,
    default: 0,
    min: 0,
    select: false,
  },
  submitedAt: {
    type: Date,
    default:Date.now,
  }
})
signUpSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'admin' },
    name: 'one_administrator_account',
  }
);
signUpSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
})
const SignUpForm = mongoose.model("SignUpFrom", signUpSchema);
module.exports = SignUpForm;
