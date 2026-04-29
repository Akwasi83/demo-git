# 🌐 Azure Translator Dashboard

A beautiful, modern web application for managing Azure Translator API keys and performing text translations. Built with Python Flask, HTML5, CSS3, and vanilla JavaScript.

## Features

✨ **Modern, Attractive UI**
- Dark theme with gradient backgrounds
- Smooth animations and transitions
- Fully responsive design (mobile, tablet, desktop)
- Professional typography and spacing

🔑 **Configuration Management**
- Add and manage Azure Translator API keys
- Select translator region/location
- Custom endpoint support
- Real-time validation feedback

🔤 **Translation Features**
- Support for 10+ languages
- Real-time character counter
- Auto-save translation history
- Instant translation results

🛡️ **Security & Performance**
- HTTPS enforced
- Environment-based configuration
- CORS protection
- Error handling and logging

## Project Structure

```
translator-dashboard/
├── app.py                      # Flask backend
├── requirements.txt            # Python dependencies
├── Dockerfile                  # Container configuration
├── azure.yaml                  # Azure Developer CLI config
├── .env                        # Environment variables
├── .gitignore                  # Git ignore rules
├── translator/
│   ├── index.html              # Dashboard UI
│   ├── styles.css              # Modern styling
│   └── script.js               # Interactive features
├── infra/
│   └── main.bicep              # Infrastructure as Code
└── README.md                   # This file
```

## Getting Started

### Prerequisites

- Python 3.11+
- pip (Python package manager)
- An Azure Translator resource with API key

### Local Development

1. **Clone or download the project**
   ```bash
   cd translator-dashboard
   ```

2. **Create a virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**
   - Copy `.env` file and update with your Azure Translator credentials:
   ```bash
   TRANSLATOR_API_KEY=your-api-key-here
   TRANSLATOR_LOCATION=eastus
   ```

5. **Run the application**
   ```bash
   python app.py
   ```

6. **Access the dashboard**
   - Open your browser and navigate to `http://localhost:5000`

## Azure Deployment

### Using Azure Developer CLI (AZD)

1. **Authenticate with Azure**
   ```bash
   azd auth login
   ```

2. **Create a new environment**
   ```bash
   azd env new
   ```

3. **Provision and deploy**
   ```bash
   azd up
   ```

4. **Configure in Azure Portal**
   - Navigate to your App Service
   - Add environment variables in Configuration section:
     - `TRANSLATOR_API_KEY`: Your API key
     - `TRANSLATOR_LOCATION`: Your region

### Manual Deployment

1. **Build Docker image**
   ```bash
   docker build -t translator-dashboard .
   ```

2. **Push to Azure Container Registry**
   ```bash
   az acr build --registry <registry-name> --image translator-dashboard:latest .
   ```

3. **Deploy to App Service**
   ```bash
   az webapp deployment container config --name <app-name> --resource-group <rg> --enable-cd
   ```

## Configuration

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `TRANSLATOR_API_KEY` | Azure Translator API key | `abc123...` |
| `TRANSLATOR_LOCATION` | Translator resource region | `eastus` |
| `FLASK_ENV` | Flask environment | `development` or `production` |
| `PORT` | Server port | `5000` |

## API Endpoints

### Configuration Management

**GET /api/config**
- Get current configuration

**POST /api/config**
- Save configuration
- Body: `{ "apiKey": "...", "location": "eastus" }`

**DELETE /api/config**
- Clear configuration

### Translation

**POST /api/translate**
- Translate text
- Body: `{ "text": "Hello", "from": "en", "to": "es" }`

**GET /api/status**
- Get API status and configuration validity

## Security Best Practices

1. **Never commit `.env` files** - Use environment variables
2. **Always use HTTPS** - Enforced in production
3. **Rotate API keys** - Regularly update credentials
4. **Use least privilege** - Restrict API permissions
5. **Monitor logs** - Check Application Insights for errors

## Supported Languages

- English (en)
- Spanish (es)
- French (fr)
- German (de)
- Italian (it)
- Portuguese (pt)
- Japanese (ja)
- Chinese Simplified (zh-Hans)
- Chinese Traditional (zh-Hant)
- Korean (ko)
- Russian (ru)
- Arabic (ar)

## Troubleshooting

### Issue: "Configuration incomplete" message
**Solution:** Ensure both API Key and Location are set in the dashboard

### Issue: Translation fails
**Solution:** 
- Verify API key is valid
- Check that location matches your Azure resource
- Ensure text is under 5000 characters

### Issue: App won't start
**Solution:**
- Check Python version: `python --version` (should be 3.11+)
- Verify dependencies: `pip install -r requirements.txt`
- Check port availability: Port 5000 should be free

## Performance Tips

- Uses Flask in production with Gunicorn workers
- Static files served efficiently
- Auto-save translation history for better UX
- Configured for horizontal scaling on Azure

## Support

For issues with:
- **Azure Translator API**: [Azure Documentation](https://docs.microsoft.com/en-us/azure/cognitive-services/translator/)
- **Flask**: [Flask Documentation](https://flask.palletsprojects.com/)
- **Azure App Service**: [Azure Documentation](https://docs.microsoft.com/en-us/azure/app-service/)

## License

MIT License - Feel free to use and modify

## Version History

- **v1.0.0** - Initial release
  - Dashboard with configuration management
  - Translation integration
  - Azure App Service deployment support
  - Modern responsive UI

---

**Made with ❤️ for Azure**
