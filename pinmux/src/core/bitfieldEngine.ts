export interface BitFieldDef {
  name: string;
  lsb: number;
  width: number;
  description?: string;
}

export interface RegisterPreset {
  id: string;
  name: string;
  bits: 8 | 16 | 32;
  defaultValue: number;
  fields: BitFieldDef[];
}

export const REGISTER_PRESETS: RegisterPreset[] = [
  {
    id: 'stm32_moder',
    name: 'STM32 GPIOx_MODER',
    bits: 32,
    defaultValue: 0xa8000000,
    fields: [
      { name: 'MODER0', lsb: 0, width: 2, description: '00:In, 01:Out, 10:AF, 11:Analog' },
      { name: 'MODER1', lsb: 2, width: 2, description: 'Pin 1 mode' },
      { name: 'MODER5', lsb: 10, width: 2, description: 'Pin 5 mode (e.g. LED/SCK)' },
      { name: 'MODER13', lsb: 26, width: 2, description: 'SWDIO (10=AF)' },
      { name: 'MODER14', lsb: 28, width: 2, description: 'SWCLK (10=AF)' },
    ],
  },
  {
    id: 'esp32_gpio_enable',
    name: 'ESP32 GPIO_ENABLE_REG',
    bits: 32,
    defaultValue: 0x00200004,
    fields: [
      { name: 'GPIO2_EN', lsb: 2, width: 1, description: 'Enable output on GPIO2' },
      { name: 'GPIO21_EN', lsb: 21, width: 1, description: 'Enable output on GPIO21' },
      { name: 'GPIO22_EN', lsb: 22, width: 1, description: 'Enable output on GPIO22' },
    ],
  },
  {
    id: 'uart_lcr',
    name: '8-bit UART Line Control (LCR)',
    bits: 8,
    defaultValue: 0x03,
    fields: [
      { name: 'WLS', lsb: 0, width: 2, description: 'Word length (11 = 8-bit)' },
      { name: 'STB', lsb: 2, width: 1, description: 'Stop bits (0 = 1 stop)' },
      { name: 'PEN', lsb: 3, width: 1, description: 'Parity Enable' },
      { name: 'EPS', lsb: 4, width: 1, description: 'Even Parity Select' },
      { name: 'DLAB', lsb: 7, width: 1, description: 'Divisor Latch Access Bit' },
    ],
  },
];

export function parseRegisterInput(raw: string, bits: 8 | 16 | 32 = 32): number | null {
  const s = raw.trim().replace(/_/g, '');
  if (!s) return null;

  let parsed: number;
  if (/^0x[0-9a-f]+$/i.test(s)) {
    parsed = parseInt(s, 16);
  } else if (/^0b[01]+$/i.test(s)) {
    parsed = parseInt(s.slice(2), 2);
  } else if (/^\d+$/.test(s)) {
    parsed = parseInt(s, 10);
  } else {
    return null;
  }

  if (Number.isNaN(parsed) || parsed < 0) return null;
  const mask = bits === 32 ? 0xffffffff : (1 << bits) - 1;
  return (parsed & mask) >>> 0;
}

export function formatHex(val: number, bits: 8 | 16 | 32 = 32): string {
  const hexDigits = bits / 4;
  const mask = bits === 32 ? 0xffffffff : (1 << bits) - 1;
  return '0x' + ((val & mask) >>> 0).toString(16).toUpperCase().padStart(hexDigits, '0');
}

export function formatBin(val: number, bits: 8 | 16 | 32 = 32): string {
  const mask = bits === 32 ? 0xffffffff : (1 << bits) - 1;
  const raw = ((val & mask) >>> 0).toString(2).padStart(bits, '0');
  return raw.replace(/(.{4})/g, '$1 ').trim();
}

export function toggleBit(val: number, bit: number): number {
  return (val ^ (1 << bit)) >>> 0;
}

export function extractField(val: number, lsb: number, width: number): number {
  const mask = width >= 32 ? 0xffffffff : ((1 << width) - 1) >>> 0;
  return ((val >>> lsb) & mask) >>> 0;
}

export function setField(val: number, lsb: number, width: number, fieldVal: number): number {
  const fieldMask = width >= 32 ? 0xffffffff : ((1 << width) - 1) >>> 0;
  const shiftedMask = (fieldMask << lsb) >>> 0;
  const cleared = (val & (~shiftedMask >>> 0)) >>> 0;
  const inserted = ((fieldVal & fieldMask) << lsb) >>> 0;
  return (cleared | inserted) >>> 0;
}

export function generateCMacro(regName: string, val: number, fields: BitFieldDef[], bits: 8 | 16 | 32 = 32): string {
  const safeName = regName.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
  const lines = [`#define ${safeName}_VAL  (${formatHex(val, bits)}UL)`];

  for (const f of fields) {
    const fVal = extractField(val, f.lsb, f.width);
    const fMask = f.width >= 32 ? 0xffffffff : ((1 << f.width) - 1) >>> 0;
    const fSafe = f.name.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
    lines.push(
      `#define ${safeName}_${fSafe}_POS  (${f.lsb}U)`,
      `#define ${safeName}_${fSafe}_MSK  (0x${fMask.toString(16).toUpperCase()}UL << ${f.lsb}U)`,
      `// ${f.name} = ${fVal} (0x${fVal.toString(16).toUpperCase()})`
    );
  }
  return lines.join('\n');
}

/**
 * Parses a CMSIS-SVD <register>...</register> XML snippet into a RegisterPreset.
 */
export function parseSvdSnippet(xml: string): RegisterPreset | null {
  const regNameMatch = xml.match(/<name>\s*([^<]+?)\s*<\/name>/i);
  if (!regNameMatch) return null;

  const sizeMatch = xml.match(/<size>\s*(?:0x)?([0-9a-f]+)\s*<\/size>/i);
  const rawSize = sizeMatch ? parseInt(sizeMatch[1], sizeMatch[0].includes('0x') ? 16 : 10) : 32;
  const bits: 8 | 16 | 32 = rawSize === 8 ? 8 : rawSize === 16 ? 16 : 32;

  const resetMatch = xml.match(/<resetValue>\s*(0x[0-9a-f]+|\d+)\s*<\/resetValue>/i);
  const defaultValue = (resetMatch ? parseRegisterInput(resetMatch[1], bits) : 0) ?? 0;

  const fields: BitFieldDef[] = [];
  const fieldRegex = /<field>([\s\S]*?)<\/field>/gi;
  let m: RegExpExecArray | null;
  while ((m = fieldRegex.exec(xml)) !== null) {
    const block = m[1];
    const nameM = block.match(/<name>\s*([^<]+?)\s*<\/name>/i);
    const lsbM = block.match(/<bitOffset>\s*(\d+)\s*<\/bitOffset>/i);
    const widthM = block.match(/<bitWidth>\s*(\d+)\s*<\/bitWidth>/i);
    const descM = block.match(/<description>\s*([^<]+?)\s*<\/description>/i);
    if (nameM && lsbM && widthM) {
      fields.push({
        name: nameM[1].trim(),
        lsb: parseInt(lsbM[1], 10),
        width: parseInt(widthM[1], 10),
        description: descM ? descM[1].trim() : undefined,
      });
    }
  }

  return {
    id: `svd_${Date.now()}`,
    name: regNameMatch[1].trim(),
    bits,
    defaultValue,
    fields,
  };
}
