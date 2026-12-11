export async function sendWhatsApp(to: string, body: string): Promise<void> {
  const baseUrl = process.env.WAHA_API_URL
  const session = process.env.WAHA_SESSION ?? "default"
  const apiKey = process.env.WAHA_API_KEY

  if (!baseUrl) {
    throw new Error("WAHA_API_URL is not configured")
  }

  const chatId = to.replace("+", "") + "@c.us"

  const res = await fetch(`${baseUrl}/api/sendText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { "X-Api-Key": apiKey } : {}),
    },
    body: JSON.stringify({ chatId, text: body, session }),
  })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`WAHA error ${res.status}: ${detail}`)
  }
}
