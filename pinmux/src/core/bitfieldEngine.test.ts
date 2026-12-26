import { describe, expect, it } from 'vitest';
import {
  extractField,
  formatHex,
  generateCMacro,
  parseRegisterInput,
  parseSvdSnippet,
  setField,
  toggleBit,
} from './bitfieldEngine';

describe('bitfieldEngine', () => {
  it('parses hex, binary, and decimal inputs safely as unsigned 32-bit', () => {
    expect(parseRegisterInput('0xA8000000', 32)).toBe(0xa8000000);
    expect(parseRegisterInput('0b1010_0101', 8)).toBe(0xa5);
    expect(parseRegisterInput('255', 8)).toBe(255);
    expect(parseRegisterInput('invalid', 32)).toBeNull();
  });

  it('toggles bits and extracts/sets bitfields accurately', () => {
    let reg = 0x00000000;
    reg = toggleBit(reg, 31);
    expect(formatHex(reg, 32)).toBe('0x80000000');

    reg = setField(0x00000000, 10, 2, 0b01);
    expect(extractField(reg, 10, 2)).toBe(1);
    expect(formatHex(reg, 32)).toBe('0x00000400');
  });

  it('generates C bitwise macros', () => {
    const macro = generateCMacro('GPIOA_MODER', 0x400, [{ name: 'MODER5', lsb: 10, width: 2 }], 32);
    expect(macro).toContain('#define GPIOA_MODER_VAL  (0x00000400UL)');
    expect(macro).toContain('#define GPIOA_MODER_MODER5_POS  (10U)');
  });

  it('parses CMSIS-SVD register XML snippets', () => {
    const svd = `
      <register>
        <name>CR1</name>
        <size>32</size>
        <resetValue>0x00000000</resetValue>
        <fields>
          <field><name>UE</name><bitOffset>13</bitOffset><bitWidth>1</bitWidth><description>USART enable</description></field>
        </fields>
      </register>
    `;
    const parsed = parseSvdSnippet(svd);
    expect(parsed?.name).toBe('CR1');
    expect(parsed?.fields[0]).toMatchObject({ name: 'UE', lsb: 13, width: 1 });
  });
});
