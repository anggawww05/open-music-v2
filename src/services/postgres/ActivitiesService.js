const { Pool } = require('pg');
const { randomBytes } = require('crypto');
let _nanoid;
(async () => { ({ nanoid: _nanoid } = await import('nanoid')); })();
function nanoid(size = 16) {
  if (typeof _nanoid === 'function') return _nanoid(size);
  return randomBytes(Math.ceil(size / 2)).toString('hex').slice(0, size);
}

class ActivitiesService {
  constructor() {
    this._pool = new Pool();
  }

  async addActivity({ playlistId, songId, userId, action } = {}) {
    if (!playlistId || !songId || !userId || !action) {
      const InvariantError = require('../../exceptions/InvariantError');
      throw new InvariantError('addActivity requires playlistId, songId, userId, and action');
    }

    const id = `activity-${nanoid(16)}`;

    const query = {
      text: 'INSERT INTO playlist_song_activities VALUES($1, $2, $3, $4, $5, DEFAULT)',
      values: [id, playlistId, songId, userId, action],
    };

    await this._pool.query(query);
  }

  async getActivities(playlistId) {
    const query = {
      text: `
        SELECT users.username, songs.title, playlist_song_activities.action, playlist_song_activities.time
        FROM playlist_song_activities
        INNER JOIN users ON users.id = playlist_song_activities.user_id
        INNER JOIN songs ON songs.id = playlist_song_activities.song_id
        WHERE playlist_song_activities.playlist_id = $1
        ORDER BY playlist_song_activities.time ASC`,
      values: [playlistId],
    };

    const result = await this._pool.query(query);

    return {
      playlistId,
      activities: result.rows,
    };
  }
}

module.exports = ActivitiesService;