document.addEventListener("DOMContentLoaded", () => {
	// Fetching Data
	const load = async (date) => {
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
	};

	// Calculating values to display
	const calculateRelevantInformation = async (date) => {
		const records = await load(date);
		
		if (records.length === 0) {
			return records; // Empty object
		} else {
			let fullBusCounter = 0;
			let wheelchairCounter = 0;
			const routeCounts = {};

			for (let i = 0; i < records.length; i++) {
				const { pass_up_type, route_number } = records[i];

				if (pass_up_type === "Full Bus Pass-Up") {
					fullBusCounter++;
				} else if (pass_up_type === "Wheelchair User Pass-Up") {
					wheelchairCounter++;
				}

				// Counting the pass-ups of each route(records without a route are skipped)
				if (route_number !== undefined) {
					if (routeCounts[route_number] === undefined) {
						routeCounts[route_number] = 1;
					} else {
						routeCounts[route_number]++;
					}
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

	const showData = async (date) => {
		const container = document.getElementById("table");
		container.innerHTML = ""; // Clears the previous results

		try{
			const info = await calculateRelevantInformation(date);

			if (info.length === 0) {
				const p = document.createElement("p");
				p.textContent = "No pass-ups were found for this date. Please choose another date.";
				container.append(p)
			} else {
				// The const will be used below
				const {
					"Full Bus Pass-Up": fullBusCount,
					"Wheelchair User Pass-Up": wheelchairCount,
					lastPassUps,
				} = info;


				// Finding the key that is the route name
				let topRoute = "";
				let topRouteCount = 0;
				for (const key in info) {
					if ((key !== "Full Bus Pass-Up") && (key !== "Wheelchair User Pass-Up") && (key !== "lastPassUps")) {
						topRoute = key;
						topRouteCount = info[key];
					}
				}

				// Table 1: Summary 
				const summaryTable = document.createElement("table");
				const summaryHead = document.createElement("thead");
				const summaryHeadRow = document.createElement("tr");

				const thFullBus = document.createElement("th");
				const thWheelchair = document.createElement("th");
				const thTopRoute = document.createElement("th");
				
				thFullBus.textContent = "Full Bus Pass-Ups";
				thWheelchair.textContent = "Wheelchair Pass-Ups";
				thTopRoute.textContent = "Most Reported Route";

				summaryHeadRow.appendChild(thFullBus);
				summaryHeadRow.appendChild(thWheelchair);
				summaryHeadRow.appendChild(thTopRoute);
				summaryHead.appendChild(summaryHeadRow);

				// Creating the body of the table 1
				const summaryBody = document.createElement("tbody");
				const summaryRow = document.createElement("tr");

				const tdFullBus = document.createElement("td");
				const tdWheelchair = document.createElement("td");
				const tdTopRoute = document.createElement("td");

				tdFullBus.textContent = fullBusCount;
				tdWheelchair.textContent = wheelchairCount;		
				tdTopRoute.textContent = `${topRoute} (${topRouteCount})`;

				summaryRow.appendChild(tdFullBus);
				summaryRow.appendChild(tdWheelchair);
				summaryRow.appendChild(tdTopRoute);
				summaryBody.appendChild(summaryRow);

				summaryTable.appendChild(summaryHead);
				summaryTable.appendChild(summaryBody);

				// TABLE 2: The last 3 recent pass-ups 
				const recordsTable = document.createElement("table");
				const recordsHead = document.createElement("thead");
				const recordsHeadRow = document.createElement("tr");

				const thRoute = document.createElement("th");
				const thType = document.createElement("th");
				const thTime = document.createElement("th");

				thRoute.textContent = "Route";
				thType.textContent = "Incident Type";
				thTime.textContent = "Time";

				recordsHeadRow.appendChild(thRoute);
				recordsHeadRow.appendChild(thType);
				recordsHeadRow.appendChild(thTime);
				recordsHead.appendChild(recordsHeadRow);

				const recordsBody = document.createElement("tbody");

				// Getting information about the last 3 pass ups
				for (let i = 0; i < lastPassUps.length; i++) {
					const [routeText, timeStr, typeText] = lastPassUps[i];

					// Breaking the time into hours, minutes and AM/PM
					let hours = Number(timeStr.substring(11, 13));
					const minutes = timeStr.substring(14, 16);

					let timeSymbol = "AM";
					if (hours >= 12) {
						timeSymbol = "PM";
					}

					// Converting from 24 hours to 12 hours
					if (hours > 12) {
						hours = hours - 12;
					} else if (hours === 0) {
						hours = 12;
					}

				const timeText = `${hours}:${minutes} ${timeSymbol}`;

					const row = document.createElement("tr");

					const tdRoute = document.createElement("td");
					const tdType = document.createElement("td");
					const tdTime = document.createElement("td");

					tdRoute.textContent = routeText;
					tdType.textContent = typeText;
					tdTime.textContent = timeText;

					row.appendChild(tdRoute);
					row.appendChild(tdType);
					row.appendChild(tdTime);
					recordsBody.appendChild(row);
				}

				recordsTable.appendChild(recordsHead);
				recordsTable.appendChild(recordsBody);

				// Adding both tables to the javascript
				container.appendChild(summaryTable);
				container.appendChild(recordsTable);
			}
		} catch (error) {
			console.error("Failed to fetch Transit Pass-ups data", error.message);
			const p = document.createElement("p");
				p.textContent = "The data could not be loaded. Please try again later.";
				container.append(p)
		}
	};

	const dateInput = document.getElementById("date");
	const searchButton = document.getElementById("search");

	searchButton.addEventListener("click", () => {
		if (dateInput.value === "") {
			document.getElementById("table").textContent = "Please choose a date.";
		} else {
			showData(dateInput.value);
		}
	});
});