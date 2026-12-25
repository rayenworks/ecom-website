const settings = require('../config/settings');

function getYalidineConfig() {
  const apiId = process.env.YALIDINE_API_ID;
  const apiToken = process.env.YALIDINE_API_TOKEN;
  let baseUrl = process.env.YALIDINE_BASE_URL;
  let fromWilayaName = process.env.YALIDINE_FROM_WILAYA_NAME;

  if (!baseUrl) {
    baseUrl = 'https://api.yalidine.app/v1';
  }

  if (!fromWilayaName) {
    fromWilayaName = settings.ORIGIN_WILAYA;
  }

  if (!apiId || !apiToken) {
    const error = new Error('Yalidine API credentials are missing in .env. You can enter the tracking code manually.');
    error.statusCode = 503;
    throw error;
  }

  return {
    apiId: apiId,
    apiToken: apiToken,
    baseUrl: baseUrl,
    fromWilayaName: fromWilayaName
  };
}

function splitCustomerName(fullName) {
  const cleaned = fullName.trim();
  const parts = cleaned.split(' ');
  const nonEmptyParts = [];

  for (let i = 0; i < parts.length; i++) {
    if (parts[i].trim()) {
      nonEmptyParts.push(parts[i].trim());
    }
  }

  if (nonEmptyParts.length === 0) {
    return { firstname: 'Customer', familyname: 'Customer' };
  }

  if (nonEmptyParts.length === 1) {
    return {
      firstname: nonEmptyParts[0],
      familyname: nonEmptyParts[0]
    };
  }

  const firstname = nonEmptyParts[0];
  const rest = [];
  for (let i = 1; i < nonEmptyParts.length; i++) {
    rest.push(nonEmptyParts[i]);
  }

  return {
    firstname: firstname,
    familyname: rest.join(' ')
  };
}

function buildProductListText(items) {
  const parts = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    parts.push(item.name + ' (' + item.size + ') x' + item.quantity);
  }
  return parts.join(', ');
}

function extractTrackingCode(responseData, orderId) {
  if (!responseData || typeof responseData !== 'object') {
    return '';
  }

  if (responseData[orderId] && responseData[orderId].tracking) {
    return responseData[orderId].tracking;
  }

  if (Array.isArray(responseData.parcels) && responseData.parcels.length > 0) {
    if (responseData.parcels[0].tracking) {
      return responseData.parcels[0].tracking;
    }
  }

  if (Array.isArray(responseData.data) && responseData.data.length > 0) {
    if (responseData.data[0].tracking) {
      return responseData.data[0].tracking;
    }
  }

  if (responseData.tracking) {
    return responseData.tracking;
  }

  return '';
}

function extractParcelStatus(responseData) {
  if (!responseData || typeof responseData !== 'object') {
    return '';
  }

  let parcel = null;

  if (Array.isArray(responseData.data) && responseData.data.length > 0) {
    parcel = responseData.data[0];
  } else if (Array.isArray(responseData.parcels) && responseData.parcels.length > 0) {
    parcel = responseData.parcels[0];
  } else if (Array.isArray(responseData) && responseData.length > 0) {
    parcel = responseData[0];
  } else {
    parcel = responseData;
  }

  if (!parcel) {
    return '';
  }

  if (parcel.last_status) {
    return parcel.last_status;
  }

  if (parcel.status) {
    return parcel.status;
  }

  return '';
}

async function createYalidineParcel(order) {
  const config = getYalidineConfig();
  const orderId = order._id.toString();
  const nameParts = splitCustomerName(order.customerName);

  const parcelPayload = [
    {
      order_id: orderId,
      from_wilaya_name: config.fromWilayaName,
      firstname: nameParts.firstname,
      familyname: nameParts.familyname,
      contact_phone: order.phone,
      address: order.address,
      to_commune_name: order.commune,
      to_wilaya_name: order.wilaya,
      product_list: buildProductListText(order.items),
      price: order.total,
      do_insurance: false,
      declared_value: order.total,
      freeshipping: false,
      is_stopdesk: false,
      has_exchange: false
    }
  ];

  const response = await fetch(config.baseUrl + '/parcels', {
    method: 'POST',
    headers: {
      'X-API-ID': config.apiId,
      'X-API-TOKEN': config.apiToken,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(parcelPayload)
  });

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    let message = 'Yalidine API request failed.';
    if (data && data.message) {
      message = data.message;
    }
    const apiError = new Error(message);
    apiError.statusCode = 502;
    throw apiError;
  }

  if (data[orderId] && data[orderId].success === false) {
    const parcelError = new Error(data[orderId].message || 'Yalidine rejected parcel creation.');
    parcelError.statusCode = 400;
    throw parcelError;
  }

  const trackingCode = extractTrackingCode(data, orderId);
  if (!trackingCode) {
    const missingTrackingError = new Error('Yalidine did not return a tracking code.');
    missingTrackingError.statusCode = 502;
    throw missingTrackingError;
  }

  return {
    trackingCode: trackingCode,
    deliveryCompany: 'Yalidine'
  };
}

async function getYalidineParcelStatus(trackingCode) {
  const config = getYalidineConfig();
  const url = config.baseUrl + '/parcels?tracking=' + encodeURIComponent(trackingCode);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'X-API-ID': config.apiId,
      'X-API-TOKEN': config.apiToken,
      'Content-Type': 'application/json'
    }
  });

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    let message = 'Could not fetch delivery status from Yalidine.';
    if (data && data.message) {
      message = data.message;
    }
    const apiError = new Error(message);
    apiError.statusCode = 502;
    throw apiError;
  }

  const yalidineStatus = extractParcelStatus(data);
  if (!yalidineStatus) {
    return {
      trackingCode: trackingCode,
      yalidineStatus: 'Unknown'
    };
  }

  return {
    trackingCode: trackingCode,
    yalidineStatus: yalidineStatus
  };
}

module.exports = {
  createYalidineParcel: createYalidineParcel,
  getYalidineParcelStatus: getYalidineParcelStatus
};
