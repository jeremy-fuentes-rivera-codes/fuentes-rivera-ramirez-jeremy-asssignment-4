// Fetching Data
const load = async (date) => {
	try {
		let url = "https://data.winnipeg.ca/resource/mer2-irmb.json";

		const filteredUrl = `${url}?` +
			`$select=pass_up_type,time,route_number` +
			`&$where=(time >= '${date}T00:00:00') AND (time <= '${date}T23:59:59')` +
			`&$order=time DESC`;

		const response = await fetch(encodeURI(filteredUrl));

		if (!response.ok) {
			throw new Error(`HTTP Error! status: ${response.status}`);
		}

		// Parse the JSON response into a JavaScript object(array)
		const data = await response.json(); // Parsing the data	
		return data;
	} catch (error) {
		console.error("Failed to fetch Transit Pass-ups data", error.message);
	}
};

// Calculating values to display
const calculateRelevantInformation = async (date) => {
	const records = await load(date);
	
	if (records.length === 0) {
		return {};
	} else {
		let fullBusCounter = 0;
		let wheelchairCounter = 0;
		const routeCounts = {};

		for (let i = 0; i < records.length; i++) {
			const record = records[i];

			if (record.pass_up_type === "Full Bus Pass-Up") {
				fullBusCounter++;
			} else if (record.pass_up_type === "Wheelchair User Pass-Up") {
				wheelchairCounter++;
			}

			// Counting the pass-ups of each route
			let route = record.route_number;
			if (route === undefined) {
				route = "Unknown";
			}

			if (routeCounts[route] === undefined) {
				routeCounts[route] = 1;
			} else {
				routeCounts[route]++;
			}
		}

		// Route with the most pass-ups
		let topRoute = null;
		let topRouteCount = 0;

		for (const route in routeCounts) {
			const count = routeCounts[route];   // Value associated to each key
			if (count > topRouteCount) {
				topRoute = route;
				topRouteCount = count;
			}
		}

		// The last pass-up of the day. They are already ordered from the last one(DESC in time).
		const lastPassUps = [];
		for (let i = 0; i < 3 && i < records.length; i++) {
			lastPassUps[i] = [
				records[i].route_number,
				records[i].time,
				records[i].pass_up_type,
			];
		}

		// Building the array of objects
		const result = {};
		result["Full Bus Pass-Up"] = fullBusCounter;
		result["Wheelchair User Pass-Up"] = wheelchairCounter;
		result[topRoute] = topRouteCount;
		result["lastPassUps"] = lastPassUps;

		return result;
	}
};

console.log(calculateRelevantInformation("2026-11-10") )

