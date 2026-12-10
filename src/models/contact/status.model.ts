import statusInfo from '#/data/status.json'

export type Availability = {
  status: 'open' | 'closed'
  bookedUntil: string // YYYY-MM
  note: string
}

export const availability: Availability = statusInfo as Availability

// 現在、2026年12月までご予約をいただいています。2027年1月以降の着手でよろしければ承ります。お急ぎの場合はご相談ください。
