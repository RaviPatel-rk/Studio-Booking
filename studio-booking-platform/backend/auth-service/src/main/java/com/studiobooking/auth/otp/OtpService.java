package com.studiobooking.auth.otp;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;

import com.studiobooking.auth.entity.OtpCode;
import com.studiobooking.auth.exception.ApiException;
import com.studiobooking.auth.repository.OtpCodeRepository;
import com.studiobooking.auth.util.Hashing;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OtpService {

    private final OtpCodeRepository otpCodeRepository;
    private final OtpSender otpSender;
    private final Duration ttl;
    private final Duration resendInterval;
    private final int maxAttempts;
    private final SecureRandom random = new SecureRandom();

    public OtpService(OtpCodeRepository otpCodeRepository, OtpSender otpSender,
                      @Value("${app.otp.ttl-minutes:5}") long ttlMinutes,
                      @Value("${app.otp.resend-seconds:60}") long resendSeconds,
                      @Value("${app.otp.max-attempts:5}") int maxAttempts) {
        this.otpCodeRepository = otpCodeRepository;
        this.otpSender = otpSender;
        this.ttl = Duration.ofMinutes(ttlMinutes);
        this.resendInterval = Duration.ofSeconds(resendSeconds);
        this.maxAttempts = maxAttempts;
    }

    /** Creates and sends a code. A request that comes too soon after the previous one is ignored silently. */
    @Transactional
    public void issue(String target) {
        boolean tooSoon = otpCodeRepository.findFirstByTargetAndConsumedFalseOrderByCreatedAtDesc(target)
                .map(last -> last.getCreatedAt().plus(resendInterval).isAfter(Instant.now()))
                .orElse(false);
        if (tooSoon) {
            return;
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        otpCodeRepository.save(new OtpCode(target, hash(target, code), Instant.now().plus(ttl)));
        otpSender.send(target, code);
    }

    /**
     * Checks the latest unused code and consumes it. A wrong guess counts as an attempt;
     * noRollbackFor keeps that counter even though an exception is thrown.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public void verifyAndConsume(String target, String code) {
        OtpCode otp = otpCodeRepository.findFirstByTargetAndConsumedFalseOrderByCreatedAtDesc(target)
                .orElseThrow(OtpService::invalid);
        if (otp.getExpiresAt().isBefore(Instant.now()) || otp.getAttempts() >= maxAttempts) {
            throw invalid();
        }
        if (!Hashing.matches(otp.getCodeHash(), hash(target, code))) {
            otp.setAttempts(otp.getAttempts() + 1);
            throw invalid();
        }
        otp.setConsumed(true);
    }

    private static String hash(String target, String code) {
        return Hashing.sha256Hex(target + ":" + code);
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired code");
    }
}
