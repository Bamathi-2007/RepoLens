const express = require("express");
const cors = require("cors");
require("dotenv").config({ quiet: true });

const connectDB = require("./config/db");
const repoRoutes = require("./routes/repoRoutes");
const noteRoutes = require("./routes/noteRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "RepoLens API is running!",
        timestamp: new Date()
    });
});

app.use("/api/repos", repoRoutes);
app.use("/api/notes", noteRoutes);

app.use((req, res) => {
    res.status(404).json({ success: false, error: { message: "Route not found" } });
});

app.use(errorHandler);

if (require.main === module) {
    const startServer = async () => {
        await connectDB();
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => console.log(`RepoLens server running on port ${PORT}`));
    };

    startServer().catch(() => process.exit(1));
}

module.exports = app;
