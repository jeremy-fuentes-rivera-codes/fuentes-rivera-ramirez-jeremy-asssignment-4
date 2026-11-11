// Fetching Data
const load = async (date) => {
	try {
		let url = "https://data.winnipeg.ca/resource/mer2-irmb.json"

        const filteredUrl = `${url}?` +
			`$where=(time >= '${date}T00:00:00') AND (time <= '${date}T23:59:59')` +
			`&$order=time DESC`

		const response = await fetch(encodeURI(filteredUrl))

		if (!response.ok) {
			throw new Error(`HTTP Error! status: ${response.status}`)
		}
	} catch (error) {
		console.error("Failed to fetch Transit Pass-ups data", error.message)
	}
}

load("2026-11-09") 

