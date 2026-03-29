const express = require('express');
const router = express.Router();
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/google', async (req, res) => {
  const { idToken } = req.body;
  try {
    const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    
    // 如果走到这里，说明验证成功！
    console.log("用户身份验证通过:", payload.name);
    res.json({ message: "Success", user: payload.name });
  } catch (err) {
    res.status(401).json({ message: "Token 无效" });
  }
});

module.exports = router;