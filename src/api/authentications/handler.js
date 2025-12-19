const ClientError = require('../../exceptions/ClientError');

class AuthenticationsHandler {

  constructor({ usersService, authenticationsService, tokenManager, validator }) {
    this._usersService = usersService;
    this._authenticationsService = authenticationsService;
    this._tokenManager = tokenManager;
    this._validator = validator;
    this.postAuthenticationHandler = this.postAuthenticationHandler.bind(this);
    this.putAuthenticationHandler = this.putAuthenticationHandler.bind(this);
    this.deleteAuthenticationHandler = this.deleteAuthenticationHandler.bind(this);
  }

  async postAuthenticationHandler(request, h) {
    try {
      this._validator.validatePostAuthenticationPayload(request.payload);
      const { username, password } = request.payload;
      const userId = await this._usersService.verifyUserCredential(username, password);
      const payload = { userId };
      const accessToken = this._tokenManager.generateAccessToken(payload);
      const refreshToken = this._tokenManager.generateRefreshToken(payload);

      await this._authenticationsService.addRefreshToken(refreshToken);

      const response = h.response({
        status: 'success',
        data: {
          accessToken,
          refreshToken,
        }
      });
      response.code(201);
      return response;
    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async putAuthenticationHandler(request, h) {
    try {
      this._validator.validatePutAuthenticationPayload(request.payload);
      const { refreshToken } = request.payload;
      // verify refresh token exists in DB
      await this._authenticationsService.verifyRefreshToken(refreshToken);
      // verify token signature and extract payload
      const artifacts = this._tokenManager.verifyRefreshToken(refreshToken);
      const { userId } = artifacts;
      const newAccessToken = this._tokenManager.generateAccessToken({ userId });

      return {
        status: 'success',
        data: {
          accessToken: newAccessToken,
        },
      };

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({ status: 'fail', message: error.message });
        response.code(error.statusCode);
        return response;
      }

      const response = h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async deleteAuthenticationHandler(request, h) {
    try {
      this._validator.validateDeleteAuthenticationPayload(request.payload);
      const { refreshToken } = request.payload;
      await this._authenticationsService.verifyRefreshToken(refreshToken);
      await this._authenticationsService.deleteRefreshToken(refreshToken);

      return {
        status: 'success',
        message: 'Refresh token berhasil dihapus',
      };

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({ status: 'fail', message: error.message });
        response.code(error.statusCode);
        return response;
      }

      const response = h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' });
      response.code(500);
      console.error(error);
      return response;
    }
  }
}

module.exports = AuthenticationsHandler;