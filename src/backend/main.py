import sys
from dotenv import load_dotenv
from apscheduler.schedulers.background import BackgroundScheduler

from .config import loadConfig
from .service import runService


def main():
    load_dotenv()
    config = loadConfig()

    if len(sys.argv) > 1 and sys.argv[1] == 'trigger':
        runService(config)
        return

    # Start the scheduler in a background thread
    scheduler = BackgroundScheduler()
    hour, minute = config['runTime'].split(':')
    scheduler.add_job(
        runService, 'cron', args=[config],
        hour=int(hour), minute=int(minute),
    )
    scheduler.start()
    print(f'Scheduler started. Running daily at {config["runTime"]}')

    # Run the API server (serves both the API and the static frontend)
    import uvicorn
    from .api import app
    uvicorn.run(app, host='0.0.0.0', port=8080)


if __name__ == '__main__':
    main()
