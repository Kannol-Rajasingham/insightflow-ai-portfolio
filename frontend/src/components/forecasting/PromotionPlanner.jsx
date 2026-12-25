import { useState } from "react"

const emptyPromotion = { product_id: "", start_date: "", end_date: "", discount_percentage: "" }

function PromotionPlanner({ products = [], promotions = [], setPromotions }) {
  const [draft, setDraft] = useState(emptyPromotion)
  const [error, setError] = useState("")

  const updateDraft = (event) => {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
    setError("")
  }

  const addPromotion = (event) => {
    event.preventDefault()
    const product = products.find((item) => String(item.product_id) === draft.product_id)
    const discount = Number(draft.discount_percentage)
    if (!product || !draft.start_date || !draft.end_date || !(discount > 0 && discount <= 100)) {
      setError("Choose a product, enter both dates, and enter a discount above 0% and up to 100%.")
      return
    }
    if (draft.end_date < draft.start_date) {
      setError("The end date must be on or after the start date.")
      return
    }
    if (promotions.some((promotion) =>
      promotion.product_id === draft.product_id &&
      draft.start_date <= promotion.end_date && draft.end_date >= promotion.start_date
    )) {
      setError("A promotion already covers those dates for this product.")
      return
    }
    setPromotions([
      ...promotions,
      { ...draft, product_name: product.product_name, discount_percentage: discount },
    ])
    setDraft(emptyPromotion)
    setError("")
  }

  return (
    <section className="mt-8 rounded-xl bg-gray-900 p-6">
      <h2 className="mb-4 text-xl font-semibold">Promotion Planner</h2>

      <form onSubmit={addPromotion}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <label className="grid gap-2 text-sm">
            Product
            <select name="product_id" value={draft.product_id} onChange={updateDraft} required className="min-w-0 rounded bg-gray-800 p-2">
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.product_id} value={product.product_id}>{product.product_name}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            Start date
            <input type="date" name="start_date" value={draft.start_date} onChange={updateDraft} required className="min-w-0 rounded bg-gray-800 p-2" />
          </label>
          <label className="grid gap-2 text-sm">
            End date
            <input type="date" name="end_date" min={draft.start_date || undefined} value={draft.end_date} onChange={updateDraft} required className="min-w-0 rounded bg-gray-800 p-2" />
          </label>
          <label className="grid gap-2 text-sm">
            Discount (%)
            <input type="number" name="discount_percentage" min="0.01" max="100" step="0.01" value={draft.discount_percentage} onChange={updateDraft} required className="min-w-0 rounded bg-gray-800 p-2" />
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        <button type="submit" disabled={!products.length || promotions.length >= 100} className="mt-4 rounded bg-emerald-700 px-4 py-2 disabled:opacity-50">
          Add Promotion
        </button>
      </form>

      {promotions.length > 0 && (
        <ul aria-label="Planned promotions" className="mt-6 space-y-3">
          {promotions.map((promotion, index) => (
            <li key={`${promotion.product_id}-${promotion.start_date}`} className="rounded bg-gray-800 p-4">
              <p className="font-semibold">{promotion.product_name}</p>
              <p className="text-sm text-gray-400">{promotion.start_date} to {promotion.end_date} · {promotion.discount_percentage}% off</p>
              <button type="button" onClick={() => setPromotions(promotions.filter((_, item) => item !== index))} className="mt-2 text-sm text-rose-300">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default PromotionPlanner
