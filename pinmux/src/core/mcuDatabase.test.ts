import { describe, expect, it } from 'vitest';
import { filterPins, generatePinDefine, MCU_DATABASE } from './mcuDatabase';

describe('mcuDatabase', () => {
  it('filters ESP32 pins by protocol and safety level', () => {
    const esp32 = MCU_DATABASE.find((m) => m.id === 'esp32_wroom')!;
    const i2cPins = filterPins(esp32, 'i2c');
    expect(i2cPins.map((p) => p.gpio)).toEqual(['GPIO21', 'GPIO22']);

    const avoidPins = filterPins(esp32, '', 'avoid');
    expect(avoidPins.some((p) => p.gpio === 'GPIO6-11')).toBe(true);
  });

  it('generates valid C #define macro for a pin', () => {
    const esp32 = MCU_DATABASE.find((m) => m.id === 'esp32_wroom')!;
    const sda = esp32.pins.find((p) => p.gpio === 'GPIO21')!;
    expect(generatePinDefine('esp32', sda)).toBe('#define ESP32_I2C_SDA_PIN 21 // GPIO21 (Phys: 33)');
  });
});
