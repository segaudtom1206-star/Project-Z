import { WeaponId } from '../game/types';

interface WeaponSilhouetteProps {
  weaponId: WeaponId;
  className?: string;
  isPackAPunched?: boolean;
}

/**
 * Crisp BO2 tactical line-art weapon silhouettes with subtle dark charcoal fill (#0e0b0a)
 * and sharp currentColor mechanical outline details.
 */
export function WeaponSilhouette({
  weaponId,
  className = 'w-28 h-9',
  isPackAPunched = false,
}: WeaponSilhouetteProps) {
  const darkFill = '#0e0b0a';
  const papGlowColor = '#d946ef';
  const papCoreColor = '#f5d0fe';
  const resolvedClass = `${className} ${
    isPackAPunched
      ? 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] drop-shadow-[0_0_8px_rgba(217,70,239,0.5)]'
      : 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.96)]'
  }`;

  if (weaponId === 'M1911') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Slide */}
        <path
          d="M35 10H104L106.5 16.5H35V10Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Barrel bushing / muzzle */}
        <path
          d="M106.5 11.5H109.5V15H106.5"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {/* Frame, dust cover & beavertail */}
        <path
          d="M28 16.5H95V21.5H54L46.5 39H32.5L38.5 21.5H32L28 16.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Trigger guard & curved trigger */}
        <path
          d="M54 21.5H69L66 28.5H51.5"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M59 22C58 24.5 58.5 26 60 27"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        {/* Hammer & sights */}
        <path
          d="M29.5 12L35 11V16.5L30.5 14.5L29.5 12Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <rect x="38" y="8" width="4" height="2" fill={darkFill} stroke="currentColor" strokeWidth="1" />
        <rect x="99" y="8" width="3.5" height="2" fill={darkFill} stroke="currentColor" strokeWidth="1" />
        {/* Ejection port & slide serrations */}
        <line x1="69" y1="10" x2="82" y2="10" stroke="currentColor" strokeWidth="1.35" />
        <rect x="69" y="10.5" width="13" height="2.4" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.8" />
        <line x1="40" y1="11.5" x2="40" y2="15" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
        <line x1="43" y1="11.5" x2="43" y2="15" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
        <line x1="46" y1="11.5" x2="46" y2="15" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
        <line x1="49" y1="11.5" x2="49" y2="15" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
        {/* Grip panel & diagonal checkering */}
        <path
          d="M40.5 23.5H47L42 36.5H36L40.5 23.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.85"
          strokeLinejoin="round"
        />
        <line x1="39.5" y1="26" x2="45" y2="26" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.65" />
        <line x1="38.5" y1="29" x2="44" y2="29" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.65" />
        <line x1="37.5" y1="32" x2="43" y2="32" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.65" />
        {/* Magazine basepad */}
        <path
          d="M32 39H46.5L46 41H31.5L32 39Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M52 13.5H98" stroke={papGlowColor} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M56 14.5H90" stroke={papCoreColor} strokeWidth="0.9" strokeLinecap="round" />
            <path d="M43 24.5L39.5 35" stroke={papGlowColor} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="109.5" cy="13.2" r="2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
          </g>
        )}
      </svg>
    );
  }

  if (weaponId === 'MP5') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Collapsible MP5 Wire Stock & Buttpad */}
        <path
          d="M7 13H12V25H7V13Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="12" y1="15.5" x2="29" y2="15.5" stroke="currentColor" strokeWidth="1.35" />
        <line x1="12" y1="20" x2="29" y2="20" stroke="currentColor" strokeWidth="1.2" />
        {/* Upper Receiver */}
        <path
          d="M29 11.5H85L88 15V22H29V11.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Cocking Tube & Charging Handle */}
        <rect
          x="85"
          y="12"
          width="24"
          height="4.2"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path d="M90 12L87 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        {/* Tropical Ribbed Forend */}
        <path
          d="M82 16.2H109L106.5 23H84L82 16.2Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="88" y1="18" x2="88" y2="21.5" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.75" />
        <line x1="93" y1="18" x2="93" y2="21.5" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.75" />
        <line x1="98" y1="18" x2="98" y2="21.5" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.75" />
        <line x1="103" y1="18" x2="103" y2="21.5" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.75" />
        {/* Barrel & Tri-lug Muzzle + Front Sight Ring */}
        <rect x="109" y="14.2" width="16" height="3.2" fill={darkFill} stroke="currentColor" strokeWidth="1.25" />
        <circle cx="106" cy="10" r="2.2" fill={darkFill} stroke="currentColor" strokeWidth="1.25" />
        {/* Ejection Port & Rear Drum Sight */}
        <rect x="57" y="13.5" width="13" height="3" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.8" />
        <rect x="35" y="8.5" width="7" height="3" fill={darkFill} stroke="currentColor" strokeWidth="1.1" />
        {/* Lower Trigger Housing & Pistol Grip */}
        <path
          d="M35 22H47L41.5 37.5H33L35 22Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M47 22H59L57 27H45.5" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        {/* Curved 30-rd 9mm Magazine */}
        <path
          d="M62 22H71.5C72.5 29.5 75.5 35.5 79.5 40L70 42C66 36 63 29.5 62 22Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M66.5 24C68 30 70.5 35.5 74.2 40" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M33 15.5H54" stroke={papGlowColor} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M66.5 24.5C68 30 70.5 35.5 74 39.5" stroke={papGlowColor} strokeWidth="1.7" strokeLinecap="round" />
            <path d="M87 19.5H104" stroke={papCoreColor} strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="126" cy="15.8" r="2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
          </g>
        )}
      </svg>
    );
  }

  if (weaponId === 'REMINGTON_870') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Angled Shotgun Stock & Buttpad */}
        <path
          d="M5 18L36 14L38 23.5L8.5 33.5L5 18Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="10" y1="20" x2="12.5" y2="31.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
        {/* Receiver */}
        <path
          d="M36 13H78V23H38V13Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Ejection Port & Bolt */}
        <rect x="54" y="14.8" width="13.5" height="3.6" rx="0.6" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
        <line x1="56" y1="16.6" x2="65" y2="16.6" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
        {/* Long 12G Barrel */}
        <rect
          x="78"
          y="13.5"
          width="56"
          height="3.6"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
        />
        {/* Under-barrel Tube Magazine */}
        <rect
          x="78"
          y="18.2"
          width="45"
          height="3.2"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.25"
        />
        {/* Ribbed Pump Forend */}
        <rect
          x="82"
          y="17.2"
          width="24"
          height="6.2"
          rx="1"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <line x1="87" y1="18.2" x2="87" y2="22.4" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.8" />
        <line x1="92" y1="18.2" x2="92" y2="22.4" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.8" />
        <line x1="97" y1="18.2" x2="97" y2="22.4" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.8" />
        <line x1="102" y1="18.2" x2="102" y2="22.4" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.8" />
        {/* Trigger Guard & Front Bead Sight */}
        <path d="M40 23H52.5L49.5 28.5H39" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M45 23.5C44.5 25.5 45 26.8 46.2 27.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <rect x="130" y="11.5" width="3" height="2" fill={darkFill} stroke="currentColor" strokeWidth="1" />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M39 17H51" stroke={papGlowColor} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M40 20.5H75" stroke={papCoreColor} strokeWidth="1" strokeLinecap="round" />
            <path d="M85 20.3H103" stroke={papGlowColor} strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="135" cy="15.3" r="2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
          </g>
        )}
      </svg>
    );
  }

  if (weaponId === 'BLUNDERGAT') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Ornate Curved Wooden Stock */}
        <path
          d="M5 20.5C15 17 27 15.5 39 15.5L40.5 24.5C28.5 26.5 17 30.5 8 36L5 20.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="12" y1="21.5" x2="34" y2="19" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" />
        {/* Heavy Break-Action Twin-Hammer Receiver */}
        <path
          d="M37 12.5H72V25H39V12.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M34 10L41 8L43.5 12.5H34V10Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Massive Flared Blunderbuss Barrel */}
        <path
          d="M72 13L118 11.5L131 8.5V24.5L118 21.5L72 20V13Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="74" y1="16.5" x2="128" y2="16.5" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.75" />
        {/* Heavy Under-barrel Forend & Barrel Band */}
        <path
          d="M72 20H104L100 26H72V20Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <rect x="85" y="12.5" width="5" height="13.5" fill={darkFill} stroke="currentColor" strokeWidth="1.2" />
        {/* Engraving & Trigger Guard */}
        <rect x="46" y="15" width="18" height="6" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
        <path d="M44 25H58L55 31H43" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M47 18H63" stroke={papGlowColor} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M92 16.5H124" stroke={papGlowColor} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="86" y="13.5" width="3" height="11.5" fill={papCoreColor} />
            <ellipse cx="131" cy="16.5" rx="2.2" ry="6" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.2" />
          </g>
        )}
      </svg>
    );
  }

  if (weaponId === 'AN_94') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Folding Polymer Stock */}
        <path
          d="M6 15.5L33 13.5L34.5 23L8.5 29.5L6 15.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M12 18L29 16.5L29.5 21L13.5 25L12 18Z" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
        {/* Receiver */}
        <path
          d="M33 12.5H85L88.5 17.5V23H34.5V12.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Dust cover rib & ejection port */}
        <line x1="36" y1="15.2" x2="82" y2="15.2" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
        <rect x="58" y="16.5" width="14" height="3" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.8" />
        {/* Pistol Grip */}
        <path
          d="M40 23H49L44 37.5H36.5L40 23Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Trigger Guard */}
        <path d="M49 23H60L58 28H47.5" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        {/* Signature Canted AN-94 Magazine */}
        <path
          d="M64 23H74L80.5 40.5H70L64 23Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="69" y1="25" x2="74.5" y2="39" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
        {/* Handguard & Gas Tube */}
        <path
          d="M85 13.5H113V20H88.5L85 13.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Barrel & Two-Chamber Muzzle Brake */}
        <rect x="113" y="15" width="18" height="3" fill={darkFill} stroke="currentColor" strokeWidth="1.25" />
        <rect x="128" y="14" width="6.5" height="5" fill={darkFill} stroke="currentColor" strokeWidth="1.2" />
        {/* Iron Sights */}
        <path d="M44 9.5H51V12.5H44V9.5Z" fill={darkFill} stroke="currentColor" strokeWidth="1.05" />
        <path d="M120 10.5H124V15H120V10.5Z" fill={darkFill} stroke="currentColor" strokeWidth="1.05" />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M37 18H55" stroke={papGlowColor} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M68.5 25L73.5 38" stroke={papGlowColor} strokeWidth="1.7" strokeLinecap="round" />
            <path d="M90 16.5H109" stroke={papCoreColor} strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="135" cy="16.5" r="2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
          </g>
        )}
      </svg>
    );
  }

  if (weaponId === 'HAMR') {
    return (
      <svg
        viewBox="0 0 140 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={resolvedClass}
        aria-hidden="true"
      >
        {/* Heavy SCAR/HAMR Adjustable Stock */}
        <path
          d="M4 13.5H31V24.5L8.5 28.5L4 13.5Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <line x1="12" y1="17" x2="27" y2="17" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
        {/* Bulky Upper Receiver & Top Picatinny Rail */}
        <path
          d="M31 11H97V23H31V11Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <rect x="38" y="8.5" width="46" height="2.5" fill={darkFill} stroke="currentColor" strokeWidth="1.05" />
        <rect x="64" y="13.5" width="14" height="3.5" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.8" />
        {/* Pistol Grip */}
        <path
          d="M39 23H48L43 37.5H35.5L39 23Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M48 23H57L55 27.5H46.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Heavy Box/Drum Magazine */}
        <rect
          x="57"
          y="23"
          width="21"
          height="16.5"
          rx="1.5"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <line x1="62.5" y1="26" x2="62.5" y2="36.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.75" />
        <line x1="67.5" y1="26" x2="67.5" y2="36.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.75" />
        <line x1="72.5" y1="26" x2="72.5" y2="36.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.75" />
        {/* Vented Barrel Shroud & Heavy LMG Barrel */}
        <rect
          x="97"
          y="12.5"
          width="17"
          height="7.5"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <line x1="101" y1="16.2" x2="110" y2="16.2" stroke="currentColor" strokeWidth="1" strokeOpacity="0.8" />
        <rect x="114" y="14.5" width="21" height="3.6" fill={darkFill} stroke="currentColor" strokeWidth="1.25" />
        {/* Folded Bipod Leg */}
        <path
          d="M99 20L108 29.5H103L94 20H99Z"
          fill={darkFill}
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />

        {isPackAPunched && (
          <g className="bo2-pap-pulse">
            <path d="M35 15.5H61" stroke={papGlowColor} strokeWidth="2" strokeLinecap="round" />
            <path d="M37 19H92" stroke={papCoreColor} strokeWidth="1" strokeLinecap="round" />
            <rect x="65" y="25.5" width="5" height="11" rx="0.8" fill={papGlowColor} />
            <circle cx="136" cy="16.3" r="2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
          </g>
        )}
      </svg>
    );
  }

  // RAY GUN (and Porter's X2 Ray Gun when Pack-a-Punched)
  const rayAccent = isPackAPunched ? '#e879f9' : '#22e584';
  const rayCore = isPackAPunched ? '#fdf4ff' : '#9ff0c4';

  return (
    <svg
      viewBox="0 0 140 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={resolvedClass}
      aria-hidden="true"
    >
      {/* Retro-atomic rear fin & dial */}
      <path
        d="M18 14C18 10 24 8 34 8H58V24H28C22 24 18 20 18 14Z"
        fill={darkFill}
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="16" r="3.6" fill={darkFill} stroke={rayAccent} strokeWidth="1.4" />
      <circle cx="34" cy="16" r="1.4" fill={rayCore} />
      {/* Ergonomic Grip */}
      <path
        d="M30 24H43L37 40H25L30 24Z"
        fill={darkFill}
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="M43 24H55L52 29.5H41" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
      {/* Tapered Atomic Barrel */}
      <path
        d="M58 10L116 14V20L58 23V10Z"
        fill={darkFill}
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Iconic Glowing Plasma Rings */}
      <rect x="68" y="9" width="4" height="15" rx="1" fill={rayAccent} stroke="currentColor" strokeWidth="0.9" />
      <rect x="81" y="10" width="4" height="13" rx="1" fill={rayCore} stroke="currentColor" strokeWidth="0.9" />
      <rect x="94" y="11" width="3.5" height="11" rx="1" fill={rayAccent} stroke="currentColor" strokeWidth="0.9" />
      {/* Emitter Dish Tip */}
      <path d="M116 12L126 17L116 22V12Z" fill={rayCore} stroke="currentColor" strokeWidth="1.2" />
      {/* Top Fin Sight */}
      <path
        d="M54 4L64 10H46L54 4Z"
        fill={darkFill}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {isPackAPunched && (
        <g className="bo2-pap-pulse">
          <path d="M40 16H55" stroke={papCoreColor} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="126" cy="17" r="2.2" fill={papCoreColor} stroke={papGlowColor} strokeWidth="1.1" />
        </g>
      )}
    </svg>
  );
}
