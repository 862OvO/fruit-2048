const {
  ANIMATION
} = require('./config')

// 移动时先快后慢
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3)
}

// 合并时先放大，再恢复
function getMergeScale(t) {
  if (t < 0.5) {
    return 1 + 0.18 * (t / 0.5)
  }

  return 1.18 - 0.18 * ((t - 0.5) / 0.5)
}

// 新水果从小到大，并轻微回弹
function getSpawnScale(t) {
  const overshoot = 1.12

  if (t < 0.75) {
    return (
      0.2 +
      (overshoot - 0.2) *
      (t / 0.75)
    )
  }

  return (
    overshoot -
    (overshoot - 1) *
    ((t - 0.75) / 0.25)
  )
}

function clampProgress(value) {
  return Math.max(0, Math.min(1, value))
}

function lerp(start, end, progress) {
  return start + (end - start) * progress
}

// 创建动画控制器
function createAnimationController(options) {
  const renderer = options.renderer
  const drawBaseFrame = options.drawBaseFrame
  const canvas = renderer.canvas

  let generation = 0
  let running = false

  // 请求下一帧
  function requestNextFrame(callback) {
    if (
      canvas &&
      typeof canvas.requestAnimationFrame === 'function'
    ) {
      canvas.requestAnimationFrame(callback)
      return
    }

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(callback)
      return
    }

    setTimeout(function () {
      callback(Date.now())
    }, 16)
  }

  // 取消当前动画
  function cancel() {
    generation += 1
    running = false
  }

  function isRunning() {
    return running
  }

  // 播放移动动画
  function playMove(data, onComplete) {
    generation += 1

    const currentGeneration = generation
    const movements = data.movements
    const boardBefore = data.boardBefore

    const hiddenTileIds = movements.map(
      function (movement) {
        return movement.tileId
      }
    )

    let startTime = null
    running = true

    function drawFrame(timestamp) {
      if (currentGeneration !== generation) {
        return
      }

      const currentTime =
        typeof timestamp === 'number'
          ? timestamp
          : Date.now()

      if (startTime === null) {
        startTime = currentTime
      }

      const elapsed = currentTime - startTime

      const progress = clampProgress(
        elapsed / ANIMATION.moveDuration
      )

      const easedProgress =
        easeOutCubic(progress)

      // 绘制隐藏原水果后的棋盘
      drawBaseFrame(
        boardBefore,
        hiddenTileIds
      )

      // 绘制正在移动的水果
      movements.forEach(function (movement) {
        const start =
          renderer.getCellCenter(
            movement.from.row,
            movement.from.col
          )

        const end =
          renderer.getCellCenter(
            movement.to.row,
            movement.to.col
          )

        const currentX = lerp(
          start.x,
          end.x,
          easedProgress
        )

        const currentY = lerp(
          start.y,
          end.y,
          easedProgress
        )

        renderer.drawFruitTile(
          currentX,
          currentY,
          movement.level,
          1
        )
      })

      if (progress < 1) {
        requestNextFrame(drawFrame)
        return
      }

      running = false

      if (typeof onComplete === 'function') {
        onComplete()
      }
    }

    requestNextFrame(drawFrame)
  }

  // 播放合并后的放大回弹动画
  function playMerge(data, onComplete) {
    const merges = data.merges || []

    // 本次没有发生合并，直接进入下一步
    if (merges.length === 0) {
      running = false

      if (typeof onComplete === 'function') {
        onComplete()
      }

      return
    }

    generation += 1

    const currentGeneration = generation
    const boardAfterMove = data.boardAfterMove

    // 暂时隐藏正式棋盘中的合并水果
    const hiddenTileIds = merges.map(
      function (merge) {
        return `${merge.row}-${merge.col}`
      }
    )

    let startTime = null
    running = true

    function drawFrame(timestamp) {
      if (currentGeneration !== generation) {
        return
      }

      const currentTime =
        typeof timestamp === 'number'
          ? timestamp
          : Date.now()

      if (startTime === null) {
        startTime = currentTime
      }

      const elapsed = currentTime - startTime

      const progress = clampProgress(
        elapsed / ANIMATION.mergeDuration
      )

      const scale = getMergeScale(progress)

      // 绘制棋盘，但隐藏正在回弹的合并水果
      drawBaseFrame(
        boardAfterMove,
        hiddenTileIds
      )

      // 单独绘制放大回弹的水果
      merges.forEach(function (merge) {
        const center =
          renderer.getCellCenter(
            merge.row,
            merge.col
          )

        renderer.drawFruitTile(
          center.x,
          center.y,
          merge.level,
          scale
        )
      })

      if (progress < 1) {
        requestNextFrame(drawFrame)
        return
      }

      running = false

      if (typeof onComplete === 'function') {
        onComplete()
      }
    }

    requestNextFrame(drawFrame)
  }

// 播放新水果出现动画
function playSpawn(data, onComplete) {
  const spawn = data.spawn

  // 没有生成新水果时，直接完成
  if (!spawn) {
    running = false

    if (typeof onComplete === 'function') {
      onComplete()
    }

    return
  }

  generation += 1

  const currentGeneration = generation
  const boardAfterSpawn = data.boardAfterSpawn

  const hiddenTileIds = [
    `${spawn.row}-${spawn.col}`
  ]

  let startTime = null
  running = true

  function drawFrame(timestamp) {
    if (currentGeneration !== generation) {
      return
    }

    const currentTime =
      typeof timestamp === 'number'
        ? timestamp
        : Date.now()

    if (startTime === null) {
      startTime = currentTime
    }

    const elapsed = currentTime - startTime

    const progress = clampProgress(
      elapsed / ANIMATION.spawnDuration
    )

    const scale = getSpawnScale(progress)

    // 绘制最终棋盘，但暂时隐藏新水果
    drawBaseFrame(
      boardAfterSpawn,
      hiddenTileIds
    )

    const center =
      renderer.getCellCenter(
        spawn.row,
        spawn.col
      )

    // 单独绘制正在弹出的新水果
    renderer.drawFruitTile(
      center.x,
      center.y,
      spawn.level,
      scale
    )

    if (progress < 1) {
      requestNextFrame(drawFrame)
      return
    }

    running = false

    if (typeof onComplete === 'function') {
      onComplete()
    }
  }

  requestNextFrame(drawFrame)
}

return {
  playMove: playMove,
  playMerge: playMerge,
  playSpawn: playSpawn,
  cancel: cancel,
  isRunning: isRunning
}
}

module.exports = {
  durations: ANIMATION,
  easeOutCubic,
  getMergeScale,
  getSpawnScale,
  clampProgress,
  lerp,
  createAnimationController
}