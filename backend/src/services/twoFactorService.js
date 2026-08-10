const speakeasy = require('speakeasy');
const catchAsync = require('./../utils/catchAsync');
const qrcode = require('qrcode');

const generateSecret = function(username) {
    const secret = speakeasy.generateSecret({ length: 20 });
    const appName = 'ft_trans';

    const otpauthUrl = speakeasy.otpauthURL({
        secret: secret.base32,
        label: `${appName}:${username}`,
        issuer: appName,
        encoding: 'base32'
    });

    const secretBase32 = secret.base32;

    return {otpauthUrl, secretBase32};
}

const generateQRCode = async function(otpauthUrl) {
    const qrcodeUrl = await qrcode.toDataURL(otpauthUrl);
    return qrcodeUrl;
};

const verifyCode = function(secret, code) {
    const isTokenValid = speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: code,
    window: 1
    });

    if (isTokenValid)
        return true;
    else
        return false;
}

module.exports = {generateSecret, generateQRCode, verifyCode};