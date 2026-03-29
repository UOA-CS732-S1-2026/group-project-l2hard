// 修改后的临时 app.js (把所有逻辑放一起，方便测试)
const express = require('express');
const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

const app = express();
app.use(express.json());

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

app.post('/api/v1/auth/google', async (req, res) => {
    const { idToken } = req.body; 
    try {
        const ticket = await client.verifyIdToken({
            idToken: idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        console.log('验证成功:', payload.name);
        res.json({ success: true, name: payload.name });
    } catch (error) {
        console.error(error);
        res.status(401).json({ success: false, error: 'Token 验证失败' });
    }
});

app.listen(3000, () => console.log('验证服务器运行在 3000 端口'));