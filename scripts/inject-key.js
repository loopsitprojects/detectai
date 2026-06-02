import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load .env
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error("❌ GEMINI_API_KEY not found in .env");
    process.exit(1);
}

const configPath = path.resolve(process.cwd(), 'api/config.php');

if (fs.existsSync(configPath)) {
    let content = fs.readFileSync(configPath, 'utf8');
    
    // Replace the placeholder or existing key
    content = content.replace(
        /\$gemini_api_key = ".*";/,
        `$gemini_api_key = "${apiKey}";`
    );
    
    fs.writeFileSync(configPath, content);
    console.log("✅ GEMINI_API_KEY injected into api/config.php");
} else {
    console.error("❌ api/config.php not found");
}
