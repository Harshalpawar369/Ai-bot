const userModel = require("../models/user.model.js");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const generateToken = require("../utils/generate.token.js"); // Adjust path as needed

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
};

async function registerUser(req, res) {
    try {
        const { email, fullName, password } = req.body;

        if (!email || !password || !fullName?.firstName) {
            return res.status(400).json({ message: "All required fields must be provided" });
        }

        const isUserAlreadyExists = await userModel.findOne({ email });
        if (isUserAlreadyExists) {
            return res.status(400).json({ message: "User already exists" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const createdUser = await userModel.create({
            email,
            fullName: {
                firstName: fullName.firstName,
                lastName: fullName.lastName || ""
            },
            password: hashedPassword,
        });

        const token = generateToken(createdUser._id, createdUser.role);

        res.cookie("usertoken", token, cookieOptions);
        return res.status(201).json({
            message: "User registered successfully",
            user: {
                _id: createdUser._id,
                email: createdUser.email,
                fullName: createdUser.fullName,
                role: createdUser.role
            }
        });
    } catch (error) {
        console.error("Register Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
}

async function loginUser(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const token = generateToken(user._id, user.role);

        res.cookie("usertoken", token, cookieOptions);
        return res.status(200).json({
            message: "User logged in successfully",
            user: {
                _id: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
}

function logoutUser(req, res) {
    res.clearCookie("usertoken", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    });
    return res.status(200).json({ message: "Logged out successfully" });
}

async function isLoggedIn(req, res) {
    const token = req.cookies.usertoken;
    if (!token) {
        return res.status(200).json({ loggedIn: false });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userQuery = decoded.userId
            ? userModel.findById(decoded.userId)
            : decoded.email
                ? userModel.findOne({ email: decoded.email })
                : null;
        const user = userQuery ? await userQuery.select("email fullName role") : null;

        if (!user) {
            return res.status(200).json({ loggedIn: false });
        }
        return res.status(200).json({ loggedIn: true, user });
    } catch (error) {
        return res.status(200).json({ loggedIn: false });
    }
}

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    isLoggedIn
};
