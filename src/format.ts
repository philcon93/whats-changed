const whole = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
})
const cents = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' })

export const dollars = (n: number) => whole.format(Math.round(n))
export const dollarsAndCents = (n: number) => cents.format(n)
