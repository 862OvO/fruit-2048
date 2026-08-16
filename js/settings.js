const SOUND_STORAGE_KEY =
  'fruit2048_soundEnabled'

const VIBRATION_STORAGE_KEY =
  'fruit2048_vibrationEnabled'

// 读取布尔设置
// 没有保存过时使用默认值
function readBooleanSetting(
  key,
  defaultValue
) {
  try {
    const storedValue =
      wx.getStorageSync(key)

    if (storedValue === true) {
      return true
    }

    if (storedValue === false) {
      return false
    }
  } catch (error) {
    console.warn(
      `读取设置失败：${key}`,
      error
    )
  }

  return defaultValue
}

// 保存布尔设置
function saveBooleanSetting(key, value) {
  try {
    wx.setStorageSync(
      key,
      Boolean(value)
    )
  } catch (error) {
    console.warn(
      `保存设置失败：${key}`,
      error
    )
  }
}

function createSettingsController() {
  let panelOpen = false

  let soundEnabled =
    readBooleanSetting(
      SOUND_STORAGE_KEY,
      true
    )

  let vibrationEnabled =
    readBooleanSetting(
      VIBRATION_STORAGE_KEY,
      true
    )

  function isOpen() {
    return panelOpen
  }

  function open() {
    panelOpen = true
  }

  function close() {
    panelOpen = false
  }

  function toggle() {
    panelOpen = !panelOpen
    return panelOpen
  }

  function getSoundEnabled() {
    return soundEnabled
  }

  function getVibrationEnabled() {
    return vibrationEnabled
  }

  function setSoundEnabled(value) {
    soundEnabled = Boolean(value)

    saveBooleanSetting(
      SOUND_STORAGE_KEY,
      soundEnabled
    )

    return soundEnabled
  }

  function setVibrationEnabled(value) {
    vibrationEnabled =
      Boolean(value)

    saveBooleanSetting(
      VIBRATION_STORAGE_KEY,
      vibrationEnabled
    )

    return vibrationEnabled
  }

  function toggleSound() {
    return setSoundEnabled(
      !soundEnabled
    )
  }

  function toggleVibration() {
    return setVibrationEnabled(
      !vibrationEnabled
    )
  }

  return {
    isOpen: isOpen,
    open: open,
    close: close,
    toggle: toggle,

    getSoundEnabled:
      getSoundEnabled,

    getVibrationEnabled:
      getVibrationEnabled,

    setSoundEnabled:
      setSoundEnabled,

    setVibrationEnabled:
      setVibrationEnabled,

    toggleSound: toggleSound,

    toggleVibration:
      toggleVibration
  }
}

module.exports = {
  createSettingsController
}