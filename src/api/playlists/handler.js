const ClientError = require('../../exceptions/ClientError');
const InvariantError = require('../../exceptions/InvariantError');

class PlaylistsHandler {
  constructor(service, validator, activitiesService) {
    this._service = service;
    this._validator = validator;
    this._activitiesService = activitiesService;
    this.postPlaylistHandler = this.postPlaylistHandler.bind(this);
    this.getPlaylistsHandler = this.getPlaylistsHandler.bind(this);
    this.deletePlaylistByIdHandler = this.deletePlaylistByIdHandler.bind(this);
    this.postSongToPlaylistHandler = this.postSongToPlaylistHandler.bind(this);
    this.getPlaylistSongsHandler = this.getPlaylistSongsHandler.bind(this);
    this.deleteSongFromPlaylistHandler = this.deleteSongFromPlaylistHandler.bind(this);
    this.getPlaylistActivitiesHandler = this.getPlaylistActivitiesHandler.bind(this);
  }

  async postPlaylistHandler(request, h) {
    try {
      this._validator.validatePlaylistPayload(request.payload);

      const { name } = request.payload;
      const { userId: owner } = request.auth.credentials;

      const playlistId = await this._service.addPlaylist({ name, owner });

      const response = h.response({
        status: 'success',
        data: {
          playlistId,
        },
      });
      response.code(201);
      return response;

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async getPlaylistsHandler(request, h) {
    try {
      const { userId } = request.auth.credentials;

      const playlists = await this._service.getPlaylists(userId);

      return {
        status: 'success',
        data: {
          playlists,
        },
      };

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async deletePlaylistByIdHandler(request, h) {
    try {
      const { id } = request.params;
      const { userId: owner } = request.auth.credentials;

      await this._service.deletePlaylistById(id, owner);

      return {
        status: 'success',
        message: 'Playlist berhasil dihapus',
      };

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async postSongToPlaylistHandler(request, h) {
    try {
      this._validator.validatePlaylistSongPayload(request.payload);

      const { id: playlistId } = request.params;
      const songId = request.payload && request.payload.songId;
      if (!songId) throw new InvariantError('songId is required');
      const { userId } = request.auth.credentials;

      await this._service.verifyPlaylistAccess(playlistId, userId);

      await this._service.addSongToPlaylist({ playlistId, songId, userId });

      const response = h.response({
        status: 'success',
        message: 'Lagu berhasil ditambahkan ke playlist',
      });
      response.code(201);
      return response;

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async getPlaylistSongsHandler(request, h) {
    try {
      const { id: playlistId } = request.params;
      const { userId } = request.auth.credentials;

      console.log('User ID:', userId);
      console.log('Playlist ID:', playlistId);

      await this._service.verifyPlaylistAccess(playlistId, userId);

      const playlist = await this._service.getPlaylistSongs(playlistId);

      return {
        status: 'success',
        data: {
          playlist,
        },
      };

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async deleteSongFromPlaylistHandler(request, h) {
    try {
      this._validator.validatePlaylistSongPayload(request.payload);

      const { id: playlistId } = request.params;
      const songId = request.payload && request.payload.songId;
      if (!songId) throw new InvariantError('songId is required');
      const { userId } = request.auth.credentials;

      await this._service.verifyPlaylistAccess(playlistId, userId);

      await this._service.deleteSongFromPlaylist(playlistId, songId, userId);

      return {
        status: 'success',
        message: 'Lagu berhasil dihapus dari playlist',
      };

    } catch (error) {
      return this._handleError(error, h);
    }
  }

  async getPlaylistActivitiesHandler(request, h) {
    try {
      const { id: playlistId } = request.params;
      const { userId } = request.auth.credentials;

      await this._service.verifyPlaylistAccess(playlistId, userId);

      const activities = await this._activitiesService.getActivities(playlistId);

      return {
        status: 'success',
        data: activities,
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

module.exports = PlaylistsHandler;