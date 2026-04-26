export function maskQrToken(token: string): string {
  if (token.length <= 64) {
    return token;
  }
  return `${token.slice(0, 48)}...${token.slice(-12)}`;
}

export interface EmployeeQrPayload {
  employeeCode: string;
  name: string;
}

export function buildEmployeeQrPayload(employeeCode: string, name: string): string {
  return `EMPLOYEE_CODE=${employeeCode.trim()};EMPLOYEE_NAME=${name.trim()}`;
}

export function parseEmployeeQrPayload(value: string): EmployeeQrPayload | null {
  const prefix = "EMPLOYEE_CODE=";
  const separator = ";EMPLOYEE_NAME=";
  const trimmed = value.trim();

  if (!trimmed.startsWith(prefix)) {
    return null;
  }

  const rest = trimmed.slice(prefix.length);
  const separatorIndex = rest.indexOf(separator);

  if (separatorIndex < 0) {
    return null;
  }

  const employeeCode = rest.slice(0, separatorIndex).trim();
  const name = rest.slice(separatorIndex + separator.length).trim();

  if (!employeeCode || !name) {
    return null;
  }

  return { employeeCode, name };
}

export function normalizeScannedQrValue(value: string): string {
  const trimmed = value.trim();
  return decodeDecimalScannerOutput(trimmed) ?? trimmed;
}

function decodeDecimalScannerOutput(value: string): string | null {
  if (!value || !/^[0-9]+$/.test(value)) {
    return null;
  }

  const decoder = getShiftJisDecoder();
  let index = 0;
  let decoded = "";

  while (index < value.length) {
    if (index + 3 <= value.length) {
      const number = Number(value.slice(index, index + 3));
      if ([9, 10, 13].includes(number) || (number >= 32 && number <= 126)) {
        decoded += String.fromCharCode(number);
        index += 3;
        continue;
      }
    }

    if (decoder && index + 5 <= value.length) {
      const number = Number(value.slice(index, index + 5));
      const bytes = new Uint8Array([(number >> 8) & 0xff, number & 0xff]);
      try {
        const text = decoder.decode(bytes);
        if (text && !text.includes("\uFFFD")) {
          decoded += text;
          index += 5;
          continue;
        }
      } catch {
        return null;
      }
    }

    return null;
  }

  return decoded.startsWith("EMPLOYEE_CODE=") ? decoded : null;
}

function getShiftJisDecoder(): TextDecoder | null {
  try {
    return new TextDecoder("shift_jis", { fatal: true });
  } catch {
    return null;
  }
}
