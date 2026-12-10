import priceData from '#/data/price.json'

export type PriceRow = {
  serviceId: string
  label: string
  description: string
  amount: string
}

export const prices: PriceRow[] = [...priceData]
