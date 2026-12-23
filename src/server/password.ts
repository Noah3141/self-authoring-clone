import { createHash, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const derive = promisify(scrypt) as (
    password: string,
    salt: Buffer,
    keylen: number,
) => Promise<Buffer>;

/** Stored as scrypt$<salt>$<key>, both base64 */
export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await derive(password, salt, 64);
    return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

/** Accounts created before scrypt hold a bare base64 SHA-256 */
export function isLegacyHash(stored: string): boolean {
    return !stored.startsWith("scrypt$");
}

export async function verifyPassword(
    password: string,
    stored: string,
): Promise<boolean> {
    let expected: Buffer;
    let actual: Buffer;

    if (isLegacyHash(stored)) {
        expected = Buffer.from(stored, "base64");
        actual = createHash("sha256").update(password, "utf8").digest();
    } else {
        const [, salt = "", key = ""] = stored.split("$");
        expected = Buffer.from(key, "base64");
        actual = await derive(password, Buffer.from(salt, "base64"), 64);
    }

    return (
        expected.length === actual.length && timingSafeEqual(expected, actual)
    );
}
