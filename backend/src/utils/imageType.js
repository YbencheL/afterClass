// detect an image's type from its binary signature

export function detectImageType(buffer) {
    if (!Buffer.isBuffer(buffer))
        return null;

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (buffer.length >= 8 && buffer.subarray(0, 8)
        .equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    ) {
        return { extension: 'png', mime: 'image/png'};
    }

    // JPEG signature: FF D8 FF
    if (buffer.length >= 3 && buffer[0] === 0xff &&
        buffer[1] === 0xd8 && buffer[2] === 0xff ) {
            return {extension: 'jpg', mime: 'image/jpeg'};
    }

    // GIF images start with GIF87a or GIF89a
    if (buffer.length >= 6) {
        const signature = buffer.toString('ascii', 0, 6);

        if (signature === 'GIF87a' || signature === 'GIF89a') {
            return {extension: 'gif', mime: 'image/gif'};
        }
    }

    // WebP files contain RIFF at the start and WEBP at byte 8.
    if (buffer.length >= 18 && buffer.toString('ascii', 0, 4) === 'RIFF'
        && buffer.toString('ascii', 8, 12) === 'WEBP') {
            return {extension: 'webp', mime: 'image/webp'};
    }

    return null;
}
