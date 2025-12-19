// Quick token generation/verification test for TokenManager
process.env.ACCESS_TOKEN_KEY = 'access-secret-test';
process.env.REFRESH_TOKEN_KEY = 'refresh-secret-test';

const TokenManager = require('../src/tokenize/TokenManager');

(async () => {
  try {
    const payload = { userId: 'user-123' };
    const refreshToken = TokenManager.generateRefreshToken(payload);
    console.log('Refresh token:', refreshToken);

    const artifacts = TokenManager.verifyRefreshToken(refreshToken);
    console.log('Verified payload:', artifacts);
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
