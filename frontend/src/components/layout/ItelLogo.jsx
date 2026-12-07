import React from 'react';

export default function ItelLogo({ variant = 'dark', showTagline = false, height = 28 }) {
  const letterColor = variant === 'dark' ? '#FFFFFF' : '#111827';
  const taglineColor = variant === 'dark' ? '#D1D5DB' : '#374151';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <svg
        height={height}
        viewBox="0 0 116 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="iTEL Logo"
      >
        {/* Orange square dot on i */}
        <rect x="2" y="2" width="10" height="7" fill="#F5821F" />
        {/* Stem of i */}
        <rect x="2" y="13" width="10" height="29" fill={letterColor} />

        {/* T */}
        <rect x="19" y="2" width="26" height="8" fill={letterColor} />
        <rect x="27" y="10" width="10" height="32" fill={letterColor} />

        {/* E */}
        <rect x="51" y="2" width="10" height="40" fill={letterColor} />
        <rect x="61" y="2" width="13" height="8" fill={letterColor} />
        <rect x="61" y="18" width="11" height="7" fill={letterColor} />
        <rect x="61" y="34" width="13" height="8" fill={letterColor} />

        {/* L + Green foot */}
        <rect x="80" y="2" width="10" height="40" fill={letterColor} />
        <rect x="90" y="34" width="14" height="8" fill="#00903B" />
      </svg>

      {showTagline && (
        <div
          style={{
            fontSize: 9.5,
            lineHeight: 1.25,
            color: taglineColor,
            marginTop: 3,
            letterSpacing: '0.01em',
          }}
        >
          Immersive Technologies
          <br />
          And Entrepreneurship Labs
        </div>
      )}
    </div>
  );
}
