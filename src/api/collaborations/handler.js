const ClientError = require('../../exceptions/ClientError');
const AuthenticationError = require('../../exceptions/AuthenticationError');

class CollaborationsHandler {
  constructor(collaborationsService, playlistsService, validator) {
    this._collaborationsService = collaborationsService;
    this._playlistsService = playlistsService; 
    this._validator = validator;
    this.postCollaborationHandler = this.postCollaborationHandler.bind(this);
    this.deleteCollaborationHandler = this.deleteCollaborationHandler.bind(this);
  }

  async postCollaborationHandler(request, h) {
    try {
      this._validator.validateCollaborationPayload(request.payload);
      
      const { playlistId, userId } = request.payload;
      const credentials = request.auth && request.auth.credentials ? request.auth.credentials : null;
      if (!credentials || !credentials.userId) {
        throw new AuthenticationError('Anda perlu login untuk melakukan aksi ini');
      }
      const { userId: senderId } = credentials;

      await this._playlistsService.verifyPlaylistOwner(playlistId, senderId);

      const collaborationId = await this._collaborationsService.addCollaboration(playlistId, userId);

      const response = h.response({
        status: 'success',
        data: {
          collaborationId,
        },
      });
      response.code(201); 
      return response;

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async deleteCollaborationHandler(request, h) {
    try {
      this._validator.validateCollaborationPayload(request.payload);

      const { playlistId, userId } = request.payload;
      const credentials = request.auth && request.auth.credentials ? request.auth.credentials : null;
      if (!credentials || !credentials.userId) {
        throw new AuthenticationError('Anda perlu login untuk melakukan aksi ini');
      }
      const { userId: senderId } = credentials;

      await this._playlistsService.verifyPlaylistOwner(playlistId, senderId);

      await this._collaborationsService.deleteCollaboration(playlistId, userId);

      return {
        status: 'success',
        message: 'Kolaborator berhasil dihapus',
      };

    } catch (error) {
      return this._handleError(error, h);
    }
  }
 
  _handleError(error, h) {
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

module.exports = CollaborationsHandler;