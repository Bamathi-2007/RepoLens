
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        console.log("Connecting to MongoDB Atlas...");

        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB connected successfully!");
    } catch (error) {
        console.log("\n--- MONGODB DIAGNOSTICS ---");
        console.log("Error name:", error.name);
        console.log("Error message:", error.message);

        if (error.reason?.servers) {
            for (const [address, server] of error.reason.servers) {
                console.log("\nServer:", address);
                console.log("Server type:", server.type);
                console.log(
                    "Server error:",
                    server.error?.message || "No specific error"
                );
            }
        }

        console.log("\n--- END DIAGNOSTICS ---");
        process.exit(1);
    }
};

module.exports = connectDB;
