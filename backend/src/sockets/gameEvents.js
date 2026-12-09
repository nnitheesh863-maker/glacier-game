/**
 * Attach live climber presence and milestone relay handlers to a connected socket.
 */
export function registerGameSocketEvents(io, socket, onlineClimbers) {
  socket.on('player:join', (payload = {}) => {
    const playerId = String(payload.playerId || socket.id);
    const displayName = String(payload.displayName || 'Climber').slice(0, 24);
    onlineClimbers.set(socket.id, { playerId, displayName });
    io.emit('presence:update', { activeClimbers: Math.max(1, onlineClimbers.size) });
  });

  socket.on('game:levelStart', (payload = {}) => {
    socket.broadcast.emit('expedition:activity', {
      type: 'level_start',
      displayName: payload.displayName || 'Climber',
      levelId: payload.levelId || 1,
    });
  });

  socket.on('game:flash', (payload = {}) => {
    if (payload.grade === 'PERFECT') {
      socket.broadcast.emit('expedition:activity', {
        type: 'perfect_flash',
        displayName: payload.displayName || 'Climber',
        levelId: payload.levelId || 1,
      });
    }
  });

  socket.on('disconnect', () => {
    onlineClimbers.delete(socket.id);
    io.emit('presence:update', { activeClimbers: Math.max(1, onlineClimbers.size) });
  });
}
