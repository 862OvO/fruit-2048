// 创建音效与震动管理器
function createFeedbackManager(options) {
  let soundEnabled =
    options.soundEnabled !== false

  let vibrationEnabled =
    options.vibrationEnabled !== false

  let gameOverFeedbackPlayed = false

  // 创建一个可重复使用的音频对象
  function createAudio(src, volume) {
    if (
      typeof wx.createInnerAudioContext !==
      'function'
    ) {
      return null
    }

    const audio =
      wx.createInnerAudioContext()

    audio.src = src
    audio.autoplay = false
    audio.loop = false
    audio.volume =
      typeof volume === 'number'
        ? volume
        : 1

    audio.onError(function (error) {
      console.warn(
        `音效加载失败：${src}`,
        error
      )
    })

    return audio
  }

  // 预先创建并复用 5 个音频对象
  const audioMap = {
    move: createAudio(
      'audio/move.wav',
      0.55
    ),

    merge: createAudio(
      'audio/merge.wav',
      0.75
    ),

    spawn: createAudio(
      'audio/spawn.wav',
      0.65
    ),

    button: createAudio(
      'audio/button.wav',
      0.55
    ),

    gameover: createAudio(
      'audio/gameover.wav',
      0.75
    )
  }

  // 从头播放指定音效
  function playAudio(name) {
    if (!soundEnabled) {
      return
    }

    const audio = audioMap[name]

    if (!audio) {
      return
    }

    try {
      // 停止上一次播放，再从头播放
      audio.stop()
      audio.play()
    } catch (error) {
      console.warn(
        `音效播放失败：${name}`,
        error
      )
    }
  }

  function playMove() {
    playAudio('move')
  }

  function playMerge() {
    playAudio('merge')
  }

  function playSpawn() {
    playAudio('spawn')
  }

  function playButton() {
    playAudio('button')
  }

  // 每局游戏只允许播放一次结束音效
  // 返回 true 表示这次是首次触发
  function playGameOver() {
    if (gameOverFeedbackPlayed) {
      return false
    }

    gameOverFeedbackPlayed = true
    playAudio('gameover')

    return true
  }

  // 开始新游戏时重置结束反馈
  function resetGameOverFeedback() {
    gameOverFeedbackPlayed = false
  }

  // 一次短震动
  function vibrateShort() {
    if (
      !vibrationEnabled ||
      typeof wx.vibrateShort !== 'function'
    ) {
      return
    }

    wx.vibrateShort({
      fail: function () {
        // 开发者工具或设备不支持时静默忽略
      }
    })
  }

  // 两次短震动模拟中等反馈
  function vibrateMedium() {
    if (!vibrationEnabled) {
      return
    }

    vibrateShort()

    setTimeout(function () {
      if (vibrationEnabled) {
        vibrateShort()
      }
    }, 70)
  }

  // 游戏结束时使用明显震动
  function vibrateStrong() {
    if (
      !vibrationEnabled ||
      typeof wx.vibrateLong !== 'function'
    ) {
      return
    }

    wx.vibrateLong({
      fail: function () {
        // 开发者工具或设备不支持时静默忽略
      }
    })
  }

  function setSoundEnabled(value) {
    soundEnabled = Boolean(value)

    // 关闭声音时立即停止所有音效
    if (!soundEnabled) {
      Object.keys(audioMap).forEach(
        function (name) {
          const audio = audioMap[name]

          if (audio) {
            try {
              audio.stop()
            } catch (error) {
              // 不影响游戏运行
            }
          }
        }
      )
    }
  }

  function setVibrationEnabled(value) {
    vibrationEnabled = Boolean(value)
  }

  function getSoundEnabled() {
    return soundEnabled
  }

  function getVibrationEnabled() {
    return vibrationEnabled
  }

  // 游戏退出时释放音频资源
  function destroy() {
    Object.keys(audioMap).forEach(
      function (name) {
        const audio = audioMap[name]

        if (
          audio &&
          typeof audio.destroy === 'function'
        ) {
          audio.destroy()
        }
      }
    )
  }

  return {
    playMove: playMove,
    playMerge: playMerge,
    playSpawn: playSpawn,
    playButton: playButton,
    playGameOver: playGameOver,

    vibrateShort: vibrateShort,
    vibrateMedium: vibrateMedium,
    vibrateStrong: vibrateStrong,

    setSoundEnabled: setSoundEnabled,
    setVibrationEnabled:
      setVibrationEnabled,

    getSoundEnabled: getSoundEnabled,
    getVibrationEnabled:
      getVibrationEnabled,

    resetGameOverFeedback:
      resetGameOverFeedback,

    destroy: destroy
  }
}

module.exports = {
  createFeedbackManager
}