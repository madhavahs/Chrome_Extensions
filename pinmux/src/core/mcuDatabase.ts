export type PinSafety = 'safe' | 'caution' | 'avoid';

export interface McuPin {
  gpio: string;
  physPin: string;
  functions: string[];
  adc?: string;
  safety: PinSafety;
  note?: string;
}

export interface McuSpec {
  id: string;
  name: string;
  arch: string;
  logicVoltage: string;
  isPro: boolean;
  pins: McuPin[];
}

export const MCU_DATABASE: McuSpec[] = [
  {
    id: 'esp32_wroom',
    name: 'ESP32-WROOM-32',
    arch: 'Xtensa LX6 Dual-Core',
    logicVoltage: '3.3V (NOT 5V tolerant)',
    isPro: false,
    pins: [
      { gpio: 'GPIO0', physPin: '25', functions: ['BOOT', 'ADC2_CH1', 'TOUCH1', 'CLK_OUT1'], adc: 'ADC2_1', safety: 'caution', note: 'Strapping pin: LOW = Download mode. Must be HIGH on normal boot.' },
      { gpio: 'GPIO2', physPin: '24', functions: ['LED_BUILTIN', 'ADC2_CH2', 'HSPI_WP'], adc: 'ADC2_2', safety: 'caution', note: 'Strapping pin: must be floating or LOW during flash.' },
      { gpio: 'GPIO4', physPin: '26', functions: ['ADC2_CH0', 'TOUCH0', 'HSPI_HD'], adc: 'ADC2_0', safety: 'safe' },
      { gpio: 'GPIO5', physPin: '29', functions: ['VSPI_CS0', 'PWM'], safety: 'caution', note: 'Strapping pin: outputs PWM at boot.' },
      { gpio: 'GPIO6-11', physPin: '20-22,17-19', functions: ['SPI_FLASH'], safety: 'avoid', note: 'Connected to internal SPI flash! Using these crashes the ESP32.' },
      { gpio: 'GPIO12', physPin: '14', functions: ['HSPI_MISO', 'ADC2_CH5', 'MTDI'], adc: 'ADC2_5', safety: 'caution', note: 'Strapping pin: HIGH sets flash voltage to 1.8V (boot fail on 3.3V flash).' },
      { gpio: 'GPIO13', physPin: '16', functions: ['HSPI_MOSI', 'ADC2_CH4', 'MTCK'], adc: 'ADC2_4', safety: 'safe' },
      { gpio: 'GPIO14', physPin: '13', functions: ['HSPI_CLK', 'ADC2_CH6', 'MTMS'], adc: 'ADC2_6', safety: 'caution', note: 'Outputs PWM signal at boot.' },
      { gpio: 'GPIO15', physPin: '23', functions: ['HSPI_CS0', 'ADC2_CH3', 'MTDO'], adc: 'ADC2_3', safety: 'caution', note: 'Strapping pin: LOW silences boot log.' },
      { gpio: 'GPIO16', physPin: '27', functions: ['UART2_RX', 'PWM'], safety: 'safe' },
      { gpio: 'GPIO17', physPin: '28', functions: ['UART2_TX', 'PWM'], safety: 'safe' },
      { gpio: 'GPIO18', physPin: '30', functions: ['VSPI_CLK', 'PWM'], safety: 'safe' },
      { gpio: 'GPIO19', physPin: '31', functions: ['VSPI_MISO', 'PWM'], safety: 'safe' },
      { gpio: 'GPIO21', physPin: '33', functions: ['I2C_SDA', 'PWM'], safety: 'safe', note: 'Default Arduino/ESP-IDF I2C SDA.' },
      { gpio: 'GPIO22', physPin: '36', functions: ['I2C_SCL', 'PWM'], safety: 'safe', note: 'Default Arduino/ESP-IDF I2C SCL.' },
      { gpio: 'GPIO23', physPin: '37', functions: ['VSPI_MOSI', 'PWM'], safety: 'safe' },
      { gpio: 'GPIO25', physPin: '10', functions: ['DAC_1', 'ADC2_CH8', 'I2S'], adc: 'ADC2_8', safety: 'safe' },
      { gpio: 'GPIO26', physPin: '11', functions: ['DAC_2', 'ADC2_CH9', 'I2S'], adc: 'ADC2_9', safety: 'safe' },
      { gpio: 'GPIO27', physPin: '12', functions: ['ADC2_CH7', 'TOUCH7'], adc: 'ADC2_7', safety: 'safe' },
      { gpio: 'GPIO32', physPin: '8', functions: ['ADC1_CH4', 'TOUCH9', '32K_XP'], adc: 'ADC1_4', safety: 'safe', note: 'ADC1 works alongside Wi-Fi (ADC2 does not!).' },
      { gpio: 'GPIO33', physPin: '9', functions: ['ADC1_CH5', 'TOUCH8', '32K_XN'], adc: 'ADC1_5', safety: 'safe' },
      { gpio: 'GPIO34-39', physPin: '4-7', functions: ['INPUT_ONLY', 'ADC1_CH0-3,6,7'], adc: 'ADC1', safety: 'caution', note: 'Input-only! No internal pull-up or pull-down resistors.' },
    ],
  },
  {
    id: 'rp2040_pico',
    name: 'RP2040 (Pi Pico)',
    arch: 'ARM Cortex-M0+ Dual-Core',
    logicVoltage: '3.3V',
    isPro: false,
    pins: [
      { gpio: 'GP0', physPin: '1', functions: ['UART0_TX', 'I2C0_SDA', 'SPI0_RX', 'PWM0_A'], safety: 'safe' },
      { gpio: 'GP1', physPin: '2', functions: ['UART0_RX', 'I2C0_SCL', 'SPI0_CS', 'PWM0_B'], safety: 'safe' },
      { gpio: 'GP2', physPin: '4', functions: ['SPI0_SCK', 'I2C1_SDA', 'PWM1_A'], safety: 'safe' },
      { gpio: 'GP3', physPin: '5', functions: ['SPI0_TX', 'I2C1_SCL', 'PWM1_B'], safety: 'safe' },
      { gpio: 'GP4', physPin: '6', functions: ['UART1_TX', 'I2C0_SDA', 'SPI0_RX', 'PWM2_A'], safety: 'safe' },
      { gpio: 'GP5', physPin: '7', functions: ['UART1_RX', 'I2C0_SCL', 'SPI0_CS', 'PWM2_B'], safety: 'safe' },
      { gpio: 'GP16', physPin: '21', functions: ['SPI0_RX', 'I2C0_SDA', 'UART0_TX', 'PWM0_A'], safety: 'safe' },
      { gpio: 'GP17', physPin: '22', functions: ['SPI0_CS', 'I2C0_SCL', 'UART0_RX', 'PWM0_B'], safety: 'safe' },
      { gpio: 'GP18', physPin: '24', functions: ['SPI0_SCK', 'I2C1_SDA', 'PWM1_A'], safety: 'safe' },
      { gpio: 'GP19', physPin: '25', functions: ['SPI0_TX', 'I2C1_SCL', 'PWM1_B'], safety: 'safe' },
      { gpio: 'GP25', physPin: 'Internal', functions: ['LED_BUILTIN'], safety: 'caution', note: 'Onboard LED (Pico W uses CYW43 WL_GPIO0 instead!).' },
      { gpio: 'GP26', physPin: '31', functions: ['ADC0', 'I2C1_SDA', 'SPI1_SCK', 'PWM5_A'], adc: 'ADC0', safety: 'safe' },
      { gpio: 'GP27', physPin: '32', functions: ['ADC1', 'I2C1_SCL', 'SPI1_TX', 'PWM5_B'], adc: 'ADC1', safety: 'safe' },
      { gpio: 'GP28', physPin: '34', functions: ['ADC2', 'UART0_TX'], adc: 'ADC2', safety: 'safe' },
    ],
  },
  {
    id: 'esp32_s3',
    name: 'ESP32-S3-WROOM-1',
    arch: 'Xtensa LX7 Dual-Core + Vector',
    logicVoltage: '3.3V',
    isPro: true,
    pins: [
      { gpio: 'GPIO0', physPin: '27', functions: ['BOOT', 'RTC_GPIO0'], safety: 'caution', note: 'Strapping pin: LOW = USB/UART Download mode.' },
      { gpio: 'GPIO10', physPin: '18', functions: ['SPI2_CS', 'ADC1_CH9', 'TOUCH10'], adc: 'ADC1_9', safety: 'safe' },
      { gpio: 'GPIO11', physPin: '19', functions: ['SPI2_MOSI', 'ADC2_CH0', 'TOUCH11'], adc: 'ADC2_0', safety: 'safe' },
      { gpio: 'GPIO12', physPin: '20', functions: ['SPI2_CLK', 'ADC2_CH1', 'TOUCH12'], adc: 'ADC2_1', safety: 'safe' },
      { gpio: 'GPIO13', physPin: '21', functions: ['SPI2_MISO', 'ADC2_CH2', 'TOUCH13'], adc: 'ADC2_2', safety: 'safe' },
      { gpio: 'GPIO19', physPin: '13', functions: ['USB_D-', 'ADC2_CH8'], safety: 'caution', note: 'Native USB OTG D-.' },
      { gpio: 'GPIO20', physPin: '14', functions: ['USB_D+', 'ADC2_CH9'], safety: 'caution', note: 'Native USB OTG D+.' },
      { gpio: 'GPIO26-32', physPin: 'Internal', functions: ['OCTAL_SPI_FLASH/PSRAM'], safety: 'avoid', note: 'Reserved for internal flash/PSRAM on Octal-SPI modules!' },
      { gpio: 'GPIO45', physPin: '39', functions: ['VSPI_SEL'], safety: 'caution', note: 'Strapping pin: selects VDD_SPI voltage (3.3V vs 1.8V).' },
      { gpio: 'GPIO46', physPin: '16', functions: ['LOG_CTRL'], safety: 'caution', note: 'Strapping pin + input-only.' },
    ],
  },
  {
    id: 'stm32f411',
    name: 'STM32F411CEU6 (Black Pill)',
    arch: 'ARM Cortex-M4F @ 100MHz',
    logicVoltage: '3.3V (Many pins 5V tolerant - FT)',
    isPro: true,
    pins: [
      { gpio: 'PA0', physPin: '10', functions: ['WKUP', 'ADC1_IN0', 'TIM2_CH1', 'USART2_CTS'], adc: 'ADC1_0', safety: 'safe' },
      { gpio: 'PA2', physPin: '12', functions: ['USART2_TX', 'TIM2_CH3', 'ADC1_IN2'], adc: 'ADC1_2', safety: 'safe' },
      { gpio: 'PA3', physPin: '13', functions: ['USART2_RX', 'TIM2_CH4', 'ADC1_IN3'], adc: 'ADC1_3', safety: 'safe' },
      { gpio: 'PA5', physPin: '15', functions: ['SPI1_SCK', 'TIM2_CH1', 'ADC1_IN5'], adc: 'ADC1_5', safety: 'safe' },
      { gpio: 'PA6', physPin: '16', functions: ['SPI1_MISO', 'TIM3_CH1', 'ADC1_IN6'], adc: 'ADC1_6', safety: 'safe' },
      { gpio: 'PA7', physPin: '17', functions: ['SPI1_MOSI', 'TIM3_CH2', 'ADC1_IN7'], adc: 'ADC1_7', safety: 'safe' },
      { gpio: 'PA9', physPin: '30', functions: ['USART1_TX', 'TIM1_CH2', 'USB_VBUS'], safety: 'caution', note: '5V tolerant; connected to USB VBUS sense on some boards.' },
      { gpio: 'PA10', physPin: '31', functions: ['USART1_RX', 'TIM1_CH3', 'USB_ID'], safety: 'safe' },
      { gpio: 'PA11', physPin: '32', functions: ['USB_OTG_FS_DM', 'USART6_TX'], safety: 'caution', note: 'USB D- line.' },
      { gpio: 'PA12', physPin: '33', functions: ['USB_OTG_FS_DP', 'USART6_RX'], safety: 'caution', note: 'USB D+ line.' },
      { gpio: 'PA13', physPin: '34', functions: ['SWDIO'], safety: 'caution', note: 'SWD Debug Data — keep free for ST-Link!' },
      { gpio: 'PA14', physPin: '37', functions: ['SWCLK'], safety: 'caution', note: 'SWD Debug Clock — keep free for ST-Link!' },
      { gpio: 'PB6', physPin: '42', functions: ['I2C1_SCL', 'TIM4_CH1', 'USART1_TX'], safety: 'safe' },
      { gpio: 'PB7', physPin: '43', functions: ['I2C1_SDA', 'TIM4_CH2', 'USART1_RX'], safety: 'safe' },
      { gpio: 'PC13', physPin: '2', functions: ['LED_BUILTIN', 'RTC_TAMP'], safety: 'caution', note: 'Active-LOW onboard LED; max 3mA sink/source.' },
    ],
  },
  {
    id: 'nrf52840',
    name: 'nRF52840',
    arch: 'ARM Cortex-M4F + BLE 5.3',
    logicVoltage: '1.7V – 3.6V',
    isPro: true,
    pins: [
      { gpio: 'P0.02', physPin: 'A12', functions: ['AIN0', 'GPIO'], adc: 'AIN0', safety: 'safe' },
      { gpio: 'P0.06', physPin: 'L1', functions: ['UART_TX', 'GPIO'], safety: 'safe' },
      { gpio: 'P0.08', physPin: 'N1', functions: ['UART_RX', 'GPIO'], safety: 'safe' },
      { gpio: 'P0.09', physPin: 'L24', functions: ['NFC1', 'GPIO'], safety: 'caution', note: 'Configured as NFC by default unless CONFIG_NFCT_PINS_AS_GPIOS is set.' },
      { gpio: 'P0.10', physPin: 'J24', functions: ['NFC2', 'GPIO'], safety: 'caution', note: 'Configured as NFC by default unless UICR NFCPINS is cleared.' },
      { gpio: 'P0.18', physPin: 'AC24', functions: ['nRESET', 'GPIO'], safety: 'caution', note: 'Hardware reset pin when PSELRESET UICR is enabled.' },
      { gpio: 'P0.26', physPin: 'G1', functions: ['I2C_SDA', 'GPIO'], safety: 'safe' },
      { gpio: 'P0.27', physPin: 'H2', functions: ['I2C_SCL', 'GPIO'], safety: 'safe' },
    ],
  },
];

export function filterPins(mcu: McuSpec, query: string, safetyFilter: PinSafety | 'all' = 'all'): McuPin[] {
  const q = query.trim().toLowerCase();
  return mcu.pins.filter((p) => {
    if (safetyFilter !== 'all' && p.safety !== safetyFilter) return false;
    if (!q) return true;
    return (
      p.gpio.toLowerCase().includes(q) ||
      p.physPin.toLowerCase().includes(q) ||
      p.functions.some((f) => f.toLowerCase().includes(q)) ||
      (p.note?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function generatePinDefine(mcuId: string, pin: McuPin): string {
  const cleanGpio = pin.gpio.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
  const numMatch = pin.gpio.match(/\d+/);
  const pinNum = numMatch ? numMatch[0] : cleanGpio;
  const primaryFunc = (pin.functions[0] || 'PIN').replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
  return `#define ${mcuId.toUpperCase()}_${primaryFunc}_PIN ${pinNum} // ${pin.gpio} (Phys: ${pin.physPin})`;
}
