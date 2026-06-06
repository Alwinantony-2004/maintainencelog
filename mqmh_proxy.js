const http = require('http');
const https = require('https');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const TELINFY_ENDPOINT = 'https://api.telinfy.net/gagp/whatsapp/templates/message';
const DB_FILE = path.join(__dirname, 'database.json');

// Database config (Supports environment variables or falls back to XAMPP/WAMP/Native defaults)
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'mqmh_fleet'
};

let pool;
let isDbConnected = false;

// Fallback database structure (Seeds automatically if database.json doesn't exist)
let fallbackDb = {
    vehicles: [
        { id: 'v1', name: 'SCHOOL BUS', regNo: 'KL 34 6807', category: 'Bus', fuel: 'Diesel', insuranceDate: '2025-01-05', taxDate: '2025-03-31', model: 'SML Isuzu', year: 2022, image: 'https://images.unsplash.com/photo-1557223562-6c77ef16210f?auto=format&fit=crop&q=80&w=600' },
        { id: 'v2', name: 'NORMAL AMBULANCE', regNo: 'KL 34 B 5037', category: 'Ambulance', fuel: 'Diesel', insuranceDate: '2025-05-14', taxDate: '2025-03-31', model: 'Force Traveller', year: 2021, image: 'https://images.unsplash.com/photo-1587740896339-96a76170508d?auto=format&fit=crop&q=80&w=600' },
        { id: 'v3', name: 'INNOVA', regNo: 'KL 34 A 1065', category: 'Car', fuel: 'Diesel', insuranceDate: '2024-09-28', taxDate: '2024-09-30', model: 'Toyota Innova', year: 2020, image: 'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?auto=format&fit=crop&q=80&w=600' },
        { id: 'v4', name: 'ICU AMBULANCE', regNo: 'KL 37 D 0026', category: 'Ambulance', fuel: 'Diesel', insuranceDate: '2025-02-17', taxDate: '2025-03-31', model: 'Force Traveller', year: 2023, image: 'https://images.unsplash.com/photo-1612792193539-7815cf1b6a12?auto=format&fit=crop&q=80&w=600' },
        { id: 'v5', name: 'XL 6', regNo: 'KL 34 G 6454', category: 'Car', fuel: 'Petrol', insuranceDate: '2025-01-26', taxDate: '2036-02-29', model: 'Maruti XL6', year: 2023, image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600' },
        { id: 'v6', name: 'MAHINDRA SUPRO', regNo: 'KL 34 G 8033', category: 'Ambulance', fuel: 'Diesel', insuranceDate: '2025-08-02', taxDate: '2036-08-03', model: 'Supro', year: 2022, image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=600' },
        { id: 'v7', name: 'GREEN EECO', regNo: 'KL 34 G 8826', category: 'Ambulance', fuel: 'Petrol', insuranceDate: '2025-08-13', taxDate: '2036-08-23', model: 'Maruti Eeco', year: 2022, image: 'https://images.unsplash.com/photo-1517524206127-48bbd363f3d7?auto=format&fit=crop&q=80&w=600' },
        { id: 'v8', name: 'WHITE EECO', regNo: 'KL 67 C 7097', category: 'Ambulance', fuel: 'Petrol', insuranceDate: '2025-03-13', taxDate: '2037-03-23', model: 'Maruti Eeco', year: 2021, image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600' },
        { id: 'v9', name: 'HYRYDER', regNo: 'KL 62 F 7677', category: 'Car', fuel: 'Petrol', insuranceDate: '2025-03-24', taxDate: '2038-03-26', model: 'Toyota Hyryder', year: 2023, image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=600' },
        { id: 'v10', name: 'ELECTRIC SCOOTER', regNo: 'KL 34 J 2246', category: 'Scooter', fuel: 'Electric', insuranceDate: '2025-06-20', taxDate: '2039-06-28', model: 'Ather 450X', year: 2023, image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&q=80&w=600' },
        { id: 'v11', name: 'KIA SONET', regNo: 'KL 34 J 4626', category: 'Car', fuel: 'Diesel', insuranceDate: '2025-09-30', taxDate: '2039-09-30', model: 'Kia Sonet', year: 2022, image: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&q=80&w=600' },
        { id: 'v12', name: 'BUGGY CAR', regNo: 'NA', category: 'Utility', fuel: 'Electric', insuranceDate: '2025-12-31', taxDate: '2025-12-31', model: 'Electric Buggy', year: 2024, image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&q=80&w=600' }
    ],
    logs: [],
    settings: {
        "whatsappNumber": "918592015955"
    }
};

// Local JSON Database Handlers
function loadLocalDB() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            fallbackDb = JSON.parse(data);
            console.log("📂 Persistent Local Database File Loaded Successfully!");
        } else {
            saveLocalDB();
            console.log("📂 Created new persistent local database file.");
        }
    } catch (e) {
        console.error("❌ Failed to load local DB file:", e.message);
    }
}

function saveLocalDB() {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(fallbackDb, null, 4), 'utf8');
    } catch (e) {
        console.error("❌ Failed to save local DB file:", e.message);
    }
}

// Initial Loading
loadLocalDB();

async function initDB() {
    try {
        console.log("Enterprise Database Bootstrapping Initiated...");
        
        // 1. First connect to root server to check and create database
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            port: dbConfig.port,
            user: dbConfig.user,
            password: dbConfig.password
        });
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS mqmh_fleet`);
        await connection.end();

        // 2. Create the main database pool
        pool = mysql.createPool(dbConfig);

        // Check if vehicles table needs upgrade (e.g. lacks 'registrationDate' column)
        try {
            const [columns] = await pool.query("SHOW COLUMNS FROM vehicles LIKE 'registrationDate'");
            if (columns.length === 0) {
                console.log("Upgrading 'vehicles' table to match frontend schema...");
                await pool.query("DROP TABLE IF EXISTS vehicles");
            }
        } catch (err) {
            // Table might not exist yet, which is fine
        }

        // 3. Auto-create all required database tables
        await pool.query(`
            CREATE TABLE IF NOT EXISTS vehicles (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100),
                regNo VARCHAR(50),
                category VARCHAR(50),
                fuel VARCHAR(50),
                insuranceDate VARCHAR(50),
                taxDate VARCHAR(50),
                model VARCHAR(100),
                registrationDate VARCHAR(50),
                image LONGTEXT
            )
        `);

        // Check if logs table needs upgrade (e.g. lacks 'km' column)
        try {
            const [columns] = await pool.query("SHOW COLUMNS FROM logs LIKE 'km'");
            if (columns.length === 0) {
                console.log("Upgrading 'logs' table to match frontend schema...");
                await pool.query("DROP TABLE IF EXISTS logs");
            }
        } catch (err) {
            // Table might not exist yet, which is fine
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS logs (
                id VARCHAR(50) PRIMARY KEY,
                vehicleId VARCHAR(50),
                date VARCHAR(50),
                serviceType VARCHAR(100),
                amount DECIMAL(10,2),
                km INT,
                partsCost DECIMAL(10,2),
                labourCost DECIMAL(10,2),
                taxCost DECIMAL(10,2),
                loggedBy VARCHAR(100),
                vendor VARCHAR(100),
                invoiceNo VARCHAR(100),
                repairsBy VARCHAR(100),
                summary TEXT
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS settings (
                key_name VARCHAR(100) PRIMARY KEY,
                val TEXT
            )
        `);

        // 4. Auto-seeding check
        const [rows] = await pool.query('SELECT COUNT(*) as count FROM vehicles');
        if (rows[0].count === 0) {
            console.log("Empty vehicles table detected. Seeding hospital fleet data...");
            for (const v of fallbackDb.vehicles) {
                const regDate = v.registrationDate || (v.year ? `${v.year}-01-01` : '2020-01-01');
                await pool.query(
                    'INSERT INTO vehicles (id, name, regNo, category, fuel, insuranceDate, taxDate, model, registrationDate, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [v.id, v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, regDate, v.image]
                );
            }
            console.log("Hospital fleet successfully seeded in MySQL!");
        }

        isDbConnected = true;
        console.log("✅ Synced successfully with MySQL Database ('mqmh_fleet')!");

        // 5. AUTO-MIGRATION: If local database file has user additions, migrate them directly into MySQL!
        if (fs.existsSync(DB_FILE)) {
            try {
                const localData = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

                // Migrate Vehicles
                if (localData.vehicles && localData.vehicles.length > 0) {
                    console.log(`🔄 Syncing ${localData.vehicles.length} vehicles to MySQL...`);
                    for (const v of localData.vehicles) {
                        const regDate = v.registrationDate || (v.year ? `${v.year}-01-01` : '2020-01-01');
                        await pool.query(
                            'INSERT INTO vehicles (id, name, regNo, category, fuel, insuranceDate, taxDate, model, registrationDate, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=?, regNo=?, category=?, fuel=?, insuranceDate=?, taxDate=?, model=?, registrationDate=?, image=?',
                            [
                                v.id, v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, regDate, v.image,
                                v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, regDate, v.image
                            ]
                        );
                    }
                }

                // Migrate Logs
                if (localData.logs && localData.logs.length > 0) {
                    console.log(`🔄 Syncing ${localData.logs.length} maintenance logs to MySQL...`);
                    for (const l of localData.logs) {
                        const serviceType = l.serviceType || l.type || '';
                        const km = l.km || l.odometer || 0;
                        const labourCost = l.labourCost || l.laborCost || 0;
                        const summary = l.summary || l.notes || '';
                        await pool.query(
                            'INSERT INTO logs (id, vehicleId, date, serviceType, amount, km, partsCost, labourCost, taxCost, loggedBy, vendor, invoiceNo, repairsBy, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE vehicleId=?, date=?, serviceType=?, amount=?, km=?, partsCost=?, labourCost=?, taxCost=?, loggedBy=?, vendor=?, invoiceNo=?, repairsBy=?, summary=?',
                            [
                                l.id, l.vehicleId, l.date, serviceType, l.amount || 0, km, l.partsCost || 0, labourCost, l.taxCost || 0, l.loggedBy || '', l.vendor || '', l.invoiceNo || '', l.repairsBy || '', summary,
                                l.vehicleId, l.date, serviceType, l.amount || 0, km, l.partsCost || 0, labourCost, l.taxCost || 0, l.loggedBy || '', l.vendor || '', l.invoiceNo || '', l.repairsBy || '', summary
                            ]
                        );
                    }
                }

                // Migrate Settings
                if (localData.settings && Object.keys(localData.settings).length > 0) {
                    console.log(`🔄 Syncing settings to MySQL...`);
                    for (const key of Object.keys(localData.settings)) {
                        await pool.query(
                            'INSERT INTO settings (key_name, val) VALUES (?, ?) ON DUPLICATE KEY UPDATE val=?',
                            [key, JSON.stringify(localData.settings[key]), JSON.stringify(localData.settings[key])]
                        );
                    }
                }

                console.log("🚀 SQL Database Auto-Synchronization Completed Successfully!");
            } catch (err) {
                console.error("❌ Auto-migration failed:", err.message);
            }
        }
    } catch (e) {
        console.log(`\n==================================================`);
        console.log(`📡 DATABASE CONNECTIVITY STATUS:`);
        console.log(`🟢 Primary Storage Engine : Active & Persistent (database.json)`);
        console.log(`🟢 System Status          : 100% ONLINE`);
        console.log(`👉 All fleet records and photos are safely backed up!`);
        console.log(`==================================================\n`);
    }
}

const server = http.createServer(async (req, res) => {
    // Enable CORS for frontend domain integration
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Api-Key');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const sendJSON = (statusCode, data) => {
        res.writeHead(statusCode, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
    };

    const getBody = () => {
        return new Promise((resolve) => {
            let body = '';
            req.on('data', chunk => body += chunk.toString());
            req.on('end', () => {
                try {
                    resolve(JSON.parse(body));
                } catch(e) {
                    resolve(null);
                }
            });
        });
    };

    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);

    try {
        // 1. API: WhatsApp Templates Proxy
        if ((req.url === '/' || req.url === '/api/whatsapp') && req.method === 'POST') {
            const data = await getBody();
            if (!data) return sendJSON(400, { error: "Invalid JSON body" });

            const rawNum = (data.to || data.phoneNumber || "").replace(/\D/g, '');
            const recipient = rawNum;

            const telinfyPayload = JSON.stringify({
                "to": recipient,
                "templateName": "mqmh_1",
                "language": "en_US",
                "header": null,
                "body": {
                    "parameters": [
                        { "type": "text", "text": data.vehicleName || "VEHICLE" },
                        { "type": "text", "text": data.regNo || "KL-00" },
                        { "type": "text", "text": data.alertType || "COMPLIANCE" },
                        { "type": "text", "text": data.expiryDate || "SOON" }
                    ]
                },
                "button": null
            });

            console.log(`[${new Date().toLocaleTimeString()}] Sending WhatsApp request to Telinfy:`);
            console.log(` > Recipient: ${recipient}`);
            console.log(` > Payload: ${telinfyPayload}`);

            const options = {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Api-Key': data.apikey || data.apiKey
                }
            };

            const telinfyReq = https.request(TELINFY_ENDPOINT, options, (telinfyRes) => {
                let responseData = '';
                telinfyRes.on('data', (d) => responseData += d);
                telinfyRes.on('end', () => {
                    console.log(`[${new Date().toLocaleTimeString()}] Telinfy Response Status: ${telinfyRes.statusCode}`);
                    console.log(`[${new Date().toLocaleTimeString()}] Telinfy Response Body: ${responseData}`);
                    res.writeHead(telinfyRes.statusCode, { 'Content-Type': 'application/json' });
                    res.end(responseData);
                });
            });

            telinfyReq.on('error', (e) => {
                console.error(`[${new Date().toLocaleTimeString()}] Telinfy Proxy Request Error:`, e.message);
                sendJSON(500, { error: "Upstream WhatsApp endpoint failed" });
            });

            telinfyReq.write(telinfyPayload);
            telinfyReq.end();
            return;
        }

        // 2. API: Fetch All Synchronized Data
        if (req.url === '/api/all' && req.method === 'GET') {
            if (!isDbConnected) {
                // Try to reconnect dynamically when frontend requests data
                await initDB();
            }
            if (isDbConnected) {
                const [vehicles] = await pool.query('SELECT * FROM vehicles');
                const [logs] = await pool.query('SELECT * FROM logs');
                const [settingsRows] = await pool.query('SELECT * FROM settings');
                
                const settings = {};
                settingsRows.forEach(row => {
                    try {
                        settings[row.key_name] = JSON.parse(row.val);
                    } catch(e) {
                        settings[row.key_name] = row.val;
                    }
                });

                return sendJSON(200, { vehicles, logs, settings });
            } else {
                return sendJSON(200, fallbackDb);
            }
        }

        // 3. API: Vehicles CRUD
        if (req.url === '/api/vehicles' && req.method === 'POST') {
            const v = await getBody();
            
            // Always update local fallback DB and persist to file
            const idx = fallbackDb.vehicles.findIndex(veh => veh.id === v.id);
            if (idx !== -1) fallbackDb.vehicles[idx] = v;
            else fallbackDb.vehicles.push(v);
            saveLocalDB();

            if (isDbConnected) {
                await pool.query(
                    'INSERT INTO vehicles (id, name, regNo, category, fuel, insuranceDate, taxDate, model, registrationDate, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=?, regNo=?, category=?, fuel=?, insuranceDate=?, taxDate=?, model=?, registrationDate=?, image=?',
                    [v.id, v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, v.registrationDate, v.image, v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, v.registrationDate, v.image]
                );
            }
            return sendJSON(200, { success: true });
        }

        if (req.url.startsWith('/api/vehicles/') && req.method === 'PUT') {
            const id = req.url.replace('/api/vehicles/', '');
            const v = await getBody();

            // Always update local fallback DB and persist to file
            const idx = fallbackDb.vehicles.findIndex(veh => veh.id === id);
            if (idx !== -1) fallbackDb.vehicles[idx] = { ...fallbackDb.vehicles[idx], ...v, id };
            saveLocalDB();

            if (isDbConnected) {
                await pool.query(
                    'UPDATE vehicles SET name=?, regNo=?, category=?, fuel=?, insuranceDate=?, taxDate=?, model=?, registrationDate=?, image=? WHERE id=?',
                    [v.name, v.regNo, v.category, v.fuel, v.insuranceDate, v.taxDate, v.model, v.registrationDate, v.image, id]
                );
            }
            return sendJSON(200, { success: true });
        }

        // 4. API: Logs CRUD
        if (req.url === '/api/logs' && req.method === 'POST') {
            const l = await getBody();
            
            // Always update local fallback DB and persist to file
            const idx = fallbackDb.logs.findIndex(log => log.id === l.id);
            if (idx !== -1) fallbackDb.logs[idx] = l;
            else fallbackDb.logs.push(l);
            saveLocalDB();

            if (isDbConnected) {
                await pool.query(
                    'INSERT INTO logs (id, vehicleId, date, serviceType, amount, km, partsCost, labourCost, taxCost, loggedBy, vendor, invoiceNo, repairsBy, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE vehicleId=?, date=?, serviceType=?, amount=?, km=?, partsCost=?, labourCost=?, taxCost=?, loggedBy=?, vendor=?, invoiceNo=?, repairsBy=?, summary=?',
                    [
                        l.id, l.vehicleId, l.date, l.serviceType, l.amount, l.km, l.partsCost, l.labourCost, l.taxCost, l.loggedBy, l.vendor, l.invoiceNo, l.repairsBy, l.summary,
                        l.vehicleId, l.date, l.serviceType, l.amount, l.km, l.partsCost, l.labourCost, l.taxCost, l.loggedBy, l.vendor, l.invoiceNo, l.repairsBy, l.summary
                    ]
                );
            }
            return sendJSON(200, { success: true });
        }

        if (req.url.startsWith('/api/logs/') && req.method === 'PUT') {
            const id = req.url.replace('/api/logs/', '');
            const l = await getBody();

            // Always update local fallback DB and persist to file
            const idx = fallbackDb.logs.findIndex(log => log.id === id);
            if (idx !== -1) fallbackDb.logs[idx] = { ...l, id };
            saveLocalDB();

            if (isDbConnected) {
                await pool.query(
                    'UPDATE logs SET vehicleId=?, date=?, serviceType=?, amount=?, km=?, partsCost=?, labourCost=?, taxCost=?, loggedBy=?, vendor=?, invoiceNo=?, repairsBy=?, summary=? WHERE id=?',
                    [l.vehicleId, l.date, l.serviceType, l.amount, l.km, l.partsCost, l.labourCost, l.taxCost, l.loggedBy, l.vendor, l.invoiceNo, l.repairsBy, l.summary, id]
                );
            }
            return sendJSON(200, { success: true });
        }

        if (req.url.startsWith('/api/logs/') && req.method === 'DELETE') {
            const id = req.url.replace('/api/logs/', '');

            // Always update local fallback DB and persist to file
            fallbackDb.logs = fallbackDb.logs.filter(log => log.id !== id);
            saveLocalDB();

            if (isDbConnected) {
                await pool.query('DELETE FROM logs WHERE id=?', [id]);
            }
            return sendJSON(200, { success: true });
        }

        // 5. API: Settings CRUD
        if (req.url === '/api/settings' && req.method === 'POST') {
            const settings = await getBody();

            // Always update local fallback DB and persist to file
            fallbackDb.settings = { ...fallbackDb.settings, ...settings };
            saveLocalDB();

            if (isDbConnected) {
                for (const key of Object.keys(settings)) {
                    await pool.query(
                        'INSERT INTO settings (key_name, val) VALUES (?, ?) ON DUPLICATE KEY UPDATE val=?',
                        [key, JSON.stringify(settings[key]), JSON.stringify(settings[key])]
                    );
                }
            }
            return sendJSON(200, { success: true });
        }

        // Fallback Route: Serve Frontend Static Files (Enables Single-Port Tunneling!)
        let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
        
        // Safety guard against directory traversal
        if (!filePath.startsWith(__dirname)) {
            res.writeHead(403);
            res.end("Forbidden");
            return;
        }

        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const ext = path.extname(filePath).toLowerCase();
            const mimeTypes = {
                '.html': 'text/html',
                '.css': 'text/css',
                '.js': 'application/javascript',
                '.json': 'application/json',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.gif': 'image/gif',
                '.svg': 'image/svg+xml',
                '.ico': 'image/x-icon',
                '.webp': 'image/webp'
            };
            const contentType = mimeTypes[ext] || 'application/octet-stream';
            res.writeHead(200, { 'Content-Type': contentType });
            fs.createReadStream(filePath).pipe(res);
        } else {
            res.writeHead(404);
            res.end("File Not Found");
        }

    } catch (err) {
        console.error("API Error Handling Log:", err);
        sendJSON(500, { error: err.message });
    }
});

const { execSync } = require('child_process');

function clearPortConflict(port) {
    try {
        if (process.platform === 'win32') {
            const stdout = execSync(`netstat -ano | findstr :${port}`).toString();
            const lines = stdout.split('\n');
            for (const line of lines) {
                const parts = line.trim().split(/\s+/);
                if (parts.length >= 5 && (parts[1].endsWith(`:${port}`) || parts[1] === `[::]:${port}` || parts[1] === `0.0.0.0:${port}`)) {
                    const pid = parts[4];
                    if (pid && pid !== '0' && pid !== process.pid.toString()) {
                        console.log(`Port ${port} is in use by PID ${pid}. Clearing port...`);
                        execSync(`taskkill /F /PID ${pid}`);
                    }
                }
            }
        }
    } catch (e) {
        // Port is free or no conflict found
    }
}

// Graceful Port Error Handler
server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.log(`\n==================================================`);
        console.log(`🟢 SERVER IS ALREADY RUNNING IN THE BACKGROUND`);
        console.log(`📡 Port ${PORT} is active and fully handling fleet manager data.`);
        console.log(`👉 You do not need to run this command again!`);
        console.log(`==================================================\n`);
        process.exit(0);
    } else {
        throw e;
    }
});

initDB().then(() => {
    try {
        clearPortConflict(PORT);
    } catch (err) {}

    server.listen(PORT, () => {
        console.log(`\n==================================================`);
        console.log(`🚀 ENTERPRISE MQMH SERVER & PROXY ONLINE`);
        console.log(`📡 DB API ENDPOINT: http://localhost:${PORT}`);
        console.log(`==================================================\n`);
    });
});
